import { app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme, screen, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import { ehCaminhoDeAto, ehCaminhoDePdf } from '../src/utils/caminhos';

let mainWindow: BrowserWindow | null = null;

const MAX_ARQUIVOS_RECENTES = 10;
const nomeDoHistoricoDeArquivos = () => path.join(app.getPath('userData'), 'arquivos-recentes.json');

function gravarArquivosRecentes(arquivos: string[]): void {
  try {
    fs.writeFileSync(nomeDoHistoricoDeArquivos(), JSON.stringify(arquivos.slice(0, MAX_ARQUIVOS_RECENTES)));
  } catch {
    // O histórico é auxiliar: não pode impedir a abertura do documento.
  }
}

function lerArquivosRecentes(): string[] {
  try {
    const guardados = JSON.parse(fs.readFileSync(nomeDoHistoricoDeArquivos(), 'utf8'));
    if (!Array.isArray(guardados)) return [];

    const existentes = guardados.filter(
      (caminho): caminho is string =>
        typeof caminho === 'string' && path.isAbsolute(caminho) && fs.existsSync(caminho)
    );
    if (existentes.length !== guardados.length) gravarArquivosRecentes(existentes);
    return existentes.slice(0, MAX_ARQUIVOS_RECENTES);
  } catch {
    return [];
  }
}

function registrarArquivoRecente(caminho: string): void {
  gravarArquivosRecentes([caminho, ...lerArquivosRecentes().filter((item) => item !== caminho)]);
}

const rendererDaJanela = (janela?: Electron.BaseWindow): BrowserWindow | undefined =>
  janela ? BrowserWindow.fromId(janela.id) ?? undefined : undefined;

/*
 * Tema do chrome — os mesmos três valores de src/utils/tema.ts. Quem guarda a
 * preferência é o renderer (localStorage); o processo principal só mantém o
 * menu e o `nativeTheme` alinhados, e repassa a escolha feita pelo menu.
 */
type Tema = 'claro' | 'escuro' | 'sistema';

let temaCorrente: Tema = 'claro';

const alinharTemaNativo = (tema: Tema) => {
  nativeTheme.themeSource = tema === 'sistema' ? 'system' : tema === 'escuro' ? 'dark' : 'light';
};

/**
 * Menu da aplicação. Os papéis padrão de edição ficam — o campo editável da
 * folha depende de recortar/copiar/colar do sistema — e "Exibir" ganha o
 * item de tema, que dispara o mesmo canal do alternador da barra.
 */
const construirMenu = () => {
  const comando = (nome: 'novo' | 'abrir' | 'abrirUrl'): Electron.MenuItemConstructorOptions => ({
    click: (_item, janela) => rendererDaJanela(janela)?.webContents.send('arquivo:menu', nome),
  });
  const recentes = lerArquivosRecentes();
  const itensRecentes: Electron.MenuItemConstructorOptions[] = recentes.length > 0
    ? recentes.map((caminho) => ({
        label: path.basename(caminho),
        sublabel: caminho,
        click: (_item, janela) => rendererDaJanela(janela)?.webContents.send('arquivo:recente', caminho),
      }))
    : [{ label: 'Nenhum arquivo recente', enabled: false }];
  const modelo: Electron.MenuItemConstructorOptions[] = [
    ...(process.platform === 'darwin'
      ? ([{ role: 'appMenu' }] as Electron.MenuItemConstructorOptions[])
      : []),
    {
      label: 'Arquivo',
      submenu: [
        { label: 'Novo', accelerator: 'CmdOrCtrl+N', ...comando('novo') },
        { label: 'Abrir', accelerator: 'CmdOrCtrl+O', ...comando('abrir') },
        { label: 'Abrir URL', ...comando('abrirUrl') },
        { type: 'separator' },
        {
          label: 'Recentes',
          submenu: [
            { label: 'Lista de arquivos recentes', enabled: false },
            { type: 'separator' },
            ...itensRecentes,
          ],
        },
      ],
    },
    { role: 'editMenu', label: 'Editar' },
    {
      label: 'Exibir',
      submenu: [
        {
          label: 'Tema',
          submenu: (
            [
              ['claro', 'Claro'],
              ['escuro', 'Escuro'],
              ['sistema', 'Acompanhar o sistema'],
            ] as const
          ).map(([tema, rotulo]) => ({
            label: rotulo,
            type: 'radio' as const,
            checked: temaCorrente === tema,
            click: () => definirTema(tema),
          })),
        },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Tamanho normal' },
        { role: 'zoomIn', label: 'Aproximar' },
        { role: 'zoomOut', label: 'Afastar' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Tela inteira' },
        { type: 'separator' },
        { role: 'reload', label: 'Recarregar' },
        { role: 'toggleDevTools', label: 'Ferramentas do desenvolvedor' },
      ],
    },
    { role: 'windowMenu', label: 'Janela' },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(modelo));
};

/** Escolha feita no menu: alinha o sistema, o menu e todas as janelas abertas. */
const definirTema = (tema: Tema) => {
  temaCorrente = tema;
  alinharTemaNativo(tema);
  construirMenu();
  BrowserWindow.getAllWindows().forEach((janela) => {
    janela.webContents.send('tema:definir', tema);
  });
};

interface PontoDeAncoragemAberto {
  name: string;
  label: string;
  location: string;
  blockId: string;
}

interface AtoAberto {
  id: string;
  janelaId: string;
  rotulo: string;
  caminho?: string;
  ancoras: PontoDeAncoragemAberto[];
}

/** Destinos publicados por cada renderer, sem conteúdo integral dos atos. */
const atosAbertosPorRenderer = new Map<number, AtoAberto[]>();

interface LugarDaJanela {
  x: number;
  y: number;
  width: number;
  height: number;
}

/*
 * `mainWindow` só é atribuída na primeira janela: é ela que `janelaDe()` usa
 * de último recurso quando `BrowserWindow.fromWebContents` falha, e uma
 * segunda janela sobrescrevendo a referência a roubaria da primeira.
 */
function createWindow(lugar?: LugarDaJanela) {
  const janela = new BrowserWindow({
    width: lugar?.width ?? 1400,
    height: lugar?.height ?? 900,
    x: lugar?.x,
    y: lugar?.y,
    title: 'CEJ-EDITOR - Editor de Atos Normativos',
    // A cor de --color-sup-1: a janela nasce na superfície das barras, sem
    // clarão escuro antes de a página pintar.
    backgroundColor: '#f3f6f9',
    icon: path.join(__dirname, '../public/assets/marca-cej-512.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (!mainWindow) mainWindow = janela;

  /*
   * Remissão para fora do ato — um endereço da web — vai para o navegador do
   * sistema, e não para uma janela do editor: uma `BrowserWindow` nua com a
   * página do Planalto dentro não tem barra de endereço nem como voltar, e o
   * redator ficaria preso numa janela do editor que não é o editor. O que não
   * for `http`/`https` não abre em lugar nenhum.
   */
  janela.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });

  const rendererId = janela.webContents.id;
  janela.webContents.once('destroyed', () => {
    atosAbertosPorRenderer.delete(rendererId);
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    janela.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    janela.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  return janela;
}

app.whenReady().then(() => {
  construirMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

/*
 * O renderer informa a preferência salva ao abrir (localStorage é dele), e o
 * processo principal alinha o `nativeTheme` e o menu — sem retransmitir, para
 * a notícia não voltar em eco à origem.
 */
ipcMain.handle('tema:informar', (_event, tema: Tema) => {
  if (tema !== 'claro' && tema !== 'escuro' && tema !== 'sistema') return;
  if (tema === temaCorrente) return;
  temaCorrente = tema;
  alinharTemaNativo(tema);
  construirMenu();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

const paraBuffer = (content: Uint8Array | string) =>
  typeof content === 'string' ? Buffer.from(content, 'utf-8') : Buffer.from(content);

/** O HTML de leitura acompanha o HTML Planalto no mesmo diretório. */
const caminhoAlternativo = (caminho: string) => {
  const partes = path.parse(caminho);
  return path.join(partes.dir, `${partes.name}_new.html`);
};

function gravarComAlternativo(
  caminho: string,
  content: Uint8Array | string,
  contentAlternativo?: Uint8Array | string
): void {
  fs.writeFileSync(caminho, paraBuffer(content));
  if (contentAlternativo !== undefined) {
    fs.writeFileSync(caminhoAlternativo(caminho), paraBuffer(contentAlternativo));
  }
}

/*
 * A janela que pediu o diálogo — e não uma referência global.
 *
 * Com mais de uma janela aberta, o `mainWindow` de módulo penduraria o diálogo
 * de gravação da segunda janela na primeira, que nem sabe do que se trata.
 */
const janelaDe = (event: Electron.IpcMainInvokeEvent) =>
  BrowserWindow.fromWebContents(event.sender) ?? mainWindow;

ipcMain.handle('atos:publicarAbertos', (event, atos: AtoAberto[]) => {
  atosAbertosPorRenderer.set(event.sender.id, Array.isArray(atos) ? atos : []);
});

ipcMain.handle('atos:listarAbertos', (event): AtoAberto[] =>
  [...atosAbertosPorRenderer]
    .filter(([rendererId]) => rendererId !== event.sender.id)
    .flatMap(([, atos]) => atos)
);

/**
 * Pergunta onde gravar, grava, e **devolve o caminho escolhido**.
 *
 * O retorno era um booleano, e o caminho se perdia aqui dentro: por isso
 * "Salvar" abria o seletor toda vez, sem nunca aprender de que arquivo o ato
 * veio. É esse caminho que dá nome à aba e que serve de origem ao cálculo da
 * remissão relativa para outro ato.
 */
ipcMain.handle(
  'dialog:saveFile',
  async (
    event,
    content: Uint8Array | string,
    defaultName: string,
    caminhoAtual?: string,
    contentAlternativo?: Uint8Array | string
  ) => {
    const janela = janelaDe(event);
    if (!janela) return { ok: false };

    const { filePath, canceled } = await dialog.showSaveDialog(janela, {
      defaultPath: caminhoAtual || defaultName,
      filters: [
        { name: 'HTML Planalto', extensions: ['html', 'htm'] },
        { name: 'Todos os Arquivos', extensions: ['*'] },
      ],
    });

    if (canceled || !filePath) return { ok: false, cancelado: true };

    try {
      gravarComAlternativo(filePath, content, contentAlternativo);
      return { ok: true, caminho: filePath };
    } catch (error) {
      return { ok: false, erro: error instanceof Error ? error.message : 'Não foi possível gravar.' };
    }
  }
);

/** Grava por cima do arquivo de onde o ato veio, sem perguntar nada. */
ipcMain.handle(
  'arquivo:gravar',
  async (_event, caminho: string, content: Uint8Array | string, contentAlternativo?: Uint8Array | string) => {
  if (!caminho || !path.isAbsolute(caminho)) {
    return { ok: false, erro: 'Caminho de arquivo inválido.' };
  }

  try {
    gravarComAlternativo(caminho, content, contentAlternativo);
    return { ok: true };
  } catch (error) {
    return { ok: false, erro: error instanceof Error ? error.message : 'Não foi possível gravar.' };
  }
});

/** Teto de download: um ato normativo em HTML não passa de alguns megabytes. */
const MAX_DOWNLOAD_BYTES = 20 * 1024 * 1024;

/*
 * Baixa um ato publicado na internet.
 *
 * A busca acontece aqui, e não na página, por dois motivos. O primeiro é que o
 * navegador só lê de outra origem com autorização do servidor, e o planalto.gov.br
 * não a concede — dentro do aplicativo essa política não se aplica. O segundo é
 * o encoding: o retorno são os bytes crus, nunca texto já decodificado, porque
 * é a detecção adaptativa do editor que decide se o arquivo é windows-1252 ou
 * UTF-8, exatamente como faz com um arquivo do disco.
 */
ipcMain.handle('net:fetchUrl', async (_, url: string) => {
  let address: URL;
  try {
    address = new URL(url);
  } catch {
    return { ok: false, error: 'Endereço inválido.' };
  }

  // Só http(s): o processo principal lê o que lhe pedirem, e file:// aqui abriria
  // ao documento em edição uma porta para o disco da máquina.
  if (address.protocol !== 'http:' && address.protocol !== 'https:') {
    return { ok: false, error: 'Apenas endereços http:// e https:// podem ser baixados.' };
  }

  try {
    const response = await fetch(address.href, { redirect: 'follow' });
    if (!response.ok) {
      return { ok: false, error: `O servidor respondeu ${response.status} ${response.statusText}.` };
    }

    const declaredSize = Number(response.headers.get('content-length') || 0);
    if (declaredSize > MAX_DOWNLOAD_BYTES) {
      return { ok: false, error: 'O arquivo é grande demais para ser aberto como ato normativo.' };
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > MAX_DOWNLOAD_BYTES) {
      return { ok: false, error: 'O arquivo é grande demais para ser aberto como ato normativo.' };
    }

    return { ok: true, bytes: new Uint8Array(buffer) };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Não foi possível baixar o endereço.',
    };
  }
});

// IPC Handler para Abrir Arquivo Nativo (retorna buffer binario bruto)
ipcMain.handle('dialog:openFile', async (event) => {
  const janela = janelaDe(event);
  if (!janela) return null;
  const { filePaths } = await dialog.showOpenDialog(janela, {
    properties: ['openFile'],
    filters: [
      { name: 'Documentos Legislativos', extensions: ['rtf', 'doc', 'docx', 'html', 'htm'] },
      { name: 'Todos os Arquivos', extensions: ['*'] },
    ],
  });

  if (filePaths && filePaths.length > 0) {
    const filePath = filePaths[0];
    const buffer = fs.readFileSync(filePath);
    registrarArquivoRecente(filePath);
    construirMenu();
    return { filePath, buffer: new Uint8Array(buffer) };
  }
  return null;
});

ipcMain.handle('arquivo:abrirRecente', async (_event, caminho: string) => {
  if (!path.isAbsolute(caminho) || !lerArquivosRecentes().includes(caminho)) return null;

  try {
    const buffer = fs.readFileSync(caminho);
    registrarArquivoRecente(caminho);
    construirMenu();
    return { filePath: caminho, buffer: new Uint8Array(buffer) };
  } catch {
    construirMenu();
    return null;
  }
});

/*
 * Abre uma janela nova — sem payload nenhum. O renderer já gravou, antes de
 * chamar isto, o rascunho da aba sob um id de janela que nenhuma janela
 * reivindica ainda (`utils/rascunhos.ts`); a janela nova nasce com
 * `sessionStorage` vazio e adota essa sessão sozinha, no próprio arranque,
 * por ser a mais recente entre as órfãs. Não é preciso o processo principal
 * saber nada sobre abas ou documentos.
 *
 * Quando há mais de um monitor — o caso de uso da tarefa —, a janela nova
 * nasce no outro; com um só, nasce deslocada da que pediu, para não empilhar
 * exatamente por cima.
 */
ipcMain.handle('janela:nova', (event) => {
  const origem = janelaDe(event);
  const outroMonitor = origem && screen.getAllDisplays().length > 1
    ? screen.getAllDisplays().find((d) => d.id !== screen.getDisplayMatching(origem.getBounds()).id)
    : undefined;

  if (outroMonitor) {
    const largura = Math.min(1400, outroMonitor.workArea.width);
    const altura = Math.min(900, outroMonitor.workArea.height);
    createWindow({
      x: outroMonitor.workArea.x + Math.round((outroMonitor.workArea.width - largura) / 2),
      y: outroMonitor.workArea.y + Math.round((outroMonitor.workArea.height - altura) / 2),
      width: largura,
      height: altura,
    });
    return { ok: true };
  }

  if (origem) {
    const { x, y } = origem.getBounds();
    createWindow({ x: x + 40, y: y + 40, width: 1400, height: 900 });
    return { ok: true };
  }

  createWindow();
  return { ok: true };
});

/*
 * A prévia anterior desta sessão, para apagá-la ao abrir a próxima: sem isso o
 * diretório temporário do sistema junta um arquivo por clique em "Prévia".
 * Apagar só a anterior, e não a atual, deixa a janela do navegador que a
 * mostra continuar mostrando o que abriu.
 */
let previaAnterior: string | null = null;

/*
 * Bytes, e não texto: são os mesmos que "Salvar" gravaria, na codificação que o
 * cabeçalho do arquivo anuncia. Reescrevê-los como UTF-8 aqui daria uma prévia
 * de acentos quebrados.
 */
ipcMain.handle('previa:abrirNoNavegador', async (_event, bytes: Uint8Array) => {
  try {
    const tempFile = path.join(app.getPath('temp'), `previa-cej-${Date.now()}.html`);
    await fs.promises.writeFile(tempFile, Buffer.from(bytes));

    const erro = await shell.openPath(tempFile);
    if (erro) return { ok: false, erro };

    if (previaAnterior) await fs.promises.rm(previaAnterior, { force: true });
    previaAnterior = tempFile;
    return { ok: true };
  } catch (error) {
    return { ok: false, erro: error instanceof Error ? error.message : String(error) };
  }
});

/*
 * O anexo que a remissão aponta e que não é ato — na prática, o PDF da
 * exposição de motivos que acompanha toda medida provisória. Vai para o
 * programa que o sistema usa para PDF, e só PDF: entregar ao sistema qualquer
 * caminho que um ato aberto do disco cite faria de um clique numa remissão a
 * execução de um programa qualquer.
 */
ipcMain.handle('arquivo:abrirNoSistema', async (_event, caminho: string) => {
  if (!path.isAbsolute(caminho) || !ehCaminhoDePdf(caminho)) {
    return { ok: false, erro: 'Só arquivos PDF são abertos fora do editor.' };
  }
  try {
    const erro = await shell.openPath(caminho);
    return erro ? { ok: false, erro } : { ok: true };
  } catch (error) {
    return { ok: false, erro: error instanceof Error ? error.message : String(error) };
  }
});

/*
 * A remissão traz do disco arquivo do projeto, e nada mais.
 *
 * A regra é `ehCaminhoDeAto`, em `src/utils/caminhos.ts`, onde está o porquê —
 * e é a mesma que a folha consulta, para que não haja duas respostas para a
 * mesma pergunta. O caminho aqui já vem resolvido pela folha
 * (`resolverRelativo`): a remissão gravada no ato continua relativa, e é ela
 * que este caminho absoluto veio a ser, não o contrário.
 *
 * `isAbsolute` recusa o que ainda for relativo ao chegar: relativo aqui se
 * resolveria contra a pasta em que o programa foi iniciado, que não é a pasta
 * do projeto de ninguém.
 */
ipcMain.handle('arquivo:ler', async (_event, caminho: string) => {
  if (!path.isAbsolute(caminho) || !ehCaminhoDeAto(caminho)) return null;

  try {
    const bytes = await fs.promises.readFile(caminho);
    return { filePath: caminho, buffer: new Uint8Array(bytes) };
  } catch {
    return null;
  }
});
