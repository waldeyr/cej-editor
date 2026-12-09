# CEJ-EDITOR

Editor de atos normativos no padrão do Centro de Estudo Jurídicos da Secretaria Especial para Assuntos Jurídicos da Casa Civil da Presidência da República (CEJ/SAJ/PR). Web e desktop (Electron). React 18 + TypeScript + Vite +
TailwindCSS 4, sem servidor: tudo acontece no navegador do usuário.

## Para quem este programa é escrito

Para o **técnico normativo**: quem redige decretos, portarias e resoluções, conhece
a LC 95/1998 e o Decreto nº 12.002/2024 de cor, e não conhece — nem precisa conhecer
— HTML, Markdown, Git ou o que é um "bloco". A referência de usabilidade declarada
pelo projeto é o **Microsoft FrontPage**: o que se vê na tela é o documento, e cada
comando está visível numa barra, com o nome que a técnica legislativa usa.

Essa pessoa é o critério de decisão. Diante de duas soluções corretas, vence a que
ela entende sem treinamento. Ver a skill `usabilidade-normativa` antes de mexer em
qualquer coisa que ela veja ou clique.

## Comandos

```bash
npm run dev            # servidor de desenvolvimento (Vite, porta 3000)
npm test               # vitest, uma passada
npx tsc --noEmit       # checagem de tipos (o build roda isto antes de tudo)
npm run build          # tsc + vite build + bundle do Electron
npm run build:desktop  # o anterior + electron-builder
```

Rode `npx tsc --noEmit && npm test` e a **prova de abertura** (abaixo) antes de dar
qualquer trabalho por encerrado. Mudança que o usuário vê deve ser conferida no
programa rodando, não só nos testes — a folha é um `contentEditable`, e quase todo
defeito interessante mora na seleção, no cursor e no foco, que teste nenhum deste
projeto cobre hoje.

## Publicar uma versão

A tag `vX.Y.Z` e o campo `version` do `package.json` **precisam coincidir**, e a
mudança de versão se faz com `npm version X.Y.Z --no-git-tag-version` para que o
`package-lock.json` acompanhe — o `npm ci` da integração compara os dois. O nome de
cada instalador carrega essa versão; divergir da tag não quebra a publicação, mas
entrega um arquivo com o número errado no nome.

**E agora o redator vê esse número.** A barra de estado fecha com a versão, que sai do
`package.json` por substituição no build (`define`, em `vite.config.ts`, lido por
`utils/versao.ts`) — nunca de uma constante escrita à mão, que envelheceria calada e
faria o redator relatar um defeito citando a versão de outro programa. `versao.test.ts`
compara as duas pontas e falha quando alguém troca uma sem a outra.

Quem decide **para qual release** os instaladores vão é o job `publish` de
`release.yml`, pela tag que disparou o workflow (`gh release upload`) — nunca o
`--publish` embutido do electron-builder, que foi removido (`--publish never`) porque
decidia a release pela versão do `package.json`, não pela tag: quando as duas
divergiam ele publicava — ou **criava** — a release errada, calado. Foi assim que
nasceu a release solta `v1.0.0`, com um único instalador com o número trocado.

`release.yml` só publica (ou republica, com `--clobber`) quando o disparo veio de uma
tag, ou quando o disparo manual veio com a tag de destino em `release_tag`; o disparo
manual sem essa entrada serve só para conferir que o empacotamento ainda compila, e não
toca release nenhuma. O roteiro para quem usa está no README.

## Arquitetura em uma passada

Três representações do mesmo ato, e o trabalho todo é mantê-las coerentes:

| | onde vive | forma |
| :-- | :-- | :-- |
| **documento** | `src/types/legislative.ts` | `LegislativeDocument`: partes fixas + lista **plana** de `LegislativeBlock` |
| **folha** | `src/components/EditorCanvas.tsx` | um `contentEditable` por dispositivo, endereçado por `data-cej-target` |
| **arquivo** | `src/parser/htmlSerializer.ts` | HTML padrão Planalto, gravado em ISO-8859-1 |

O editor abre **vários atos ao mesmo tempo**, um por aba (`src/types/abas.ts`), mas
desenha **um de cada vez**: ver o invariante 10.

```
RTF/DOC/DOCX ─rtfParser/docParser/mammoth─┐
HTML/URL ────────deserializePlanalto──────┼──▶ LegislativeDocument ──serializeToPlanaltoHtml──▶ .html
                                          │         ▲        │
                                          └─────────┘        ▼
                                               EditorCanvas (folha)
```

Módulos que sustentam isso:

- `utils/docTargets.ts` — endereça cada campo da folha (`block:id`, `part:ementa`,
  `assinatura:0`) e reaplica HTML sobre o documento. É a ponte DOM ↔ estado.
- `utils/richText.ts` — formatação sobre uma seleção que atravessa vários campos.
  Existe porque `document.execCommand` só enxerga o campo com o foco.
- `utils/rank.ts` — posição hierárquica de cada tipo. Fonte única da trilha, da
  indentação da lista e do peso dos botões.
- `utils/blockTypes.ts` — aplicar tipo a um dispositivo e numerá-lo; e `inicioDoAnexo`,
  que diz onde a lista deixa de ser corpo e passa a ser anexo.
- `utils/anchors.ts` — remissões (`href`) e pontos de ancoragem (`name`), inclusive a
  criação automática de um endereço por dispositivo (`ancorarDispositivos`), no padrão
  de nomes do Planalto.
- `utils/citacoes.ts` — a citação do ato alterado como **região**, das aspas de abertura
  às de fechamento. O arquivo só marca as pontas; o meio se deduz (`preencherCitacoes`),
  e é dele que saem o recuo da folha e os `<blockquote>` do arquivo salvo.
- `utils/caminhos.ts` — a conta de caminho das remissões **entre arquivos**: relativizar
  um ato ao outro, resolver um relativo, classificar a forma de um `href`. Sempre POSIX,
  inclusive no Windows, porque quem manda é o `href` e não o sistema de arquivos.
- `parser/docxHtml.ts` — arruma o HTML que o mammoth devolve antes de entregá-lo ao
  leitor legislativo. O Word não escreve o padrão Planalto, e a tradução mora aqui.
- `parser/docParser.ts` — o Word binário (`.doc`, Word 97-2003): contêiner OLE, piece
  table e PAPX, entregues como tokens à mesma máquina de estados do RTF
  (`parseTokensToLegislativeDocument`) — a precisão dos dois formatos é uma só por
  construção.
- `parser/inlineHtml.ts` — o HTML de dentro do dispositivo: o que pode entrar (lista de
  permissão) e o recorte do rótulo em caracteres visíveis, que é o que faz a remissão e
  a âncora do ato publicado sobreviverem à abertura.
- `utils/encoding.ts` — detecção e gravação de ISO-8859-1 / UTF-8 / UTF-16.
- `utils/historico.ts` — desfazer e refazer (50 estados), como álgebra pura sobre o
  registro da aba. Era o gancho `useHistory`, e deixou de ser porque gancho não se
  instancia em laço e agora há uma pilha por aba.
- `utils/abas.ts` — os atos abertos: o redutor, o rótulo da aba e a marca de não salvo.
- `utils/rascunhos.ts` — recuperação em `localStorage`, uma chave por aba, mais a lista
  de abas de cada janela e o pulso que distingue "o programa reabriu" de "abriram outra
  janela". Era `utils/draft.ts`, de chave única.
- `validator/legislativeValidator.ts` — conferência formal em tempo real.

## Invariantes

Quebrar qualquer um destes é um defeito, ainda que os testes passem.

1. **O papel espelha o arquivo.** A geometria da folha (Arial 10pt, recuo de 38px,
   margens de 15px, justificação) é a mesma que o serializador escreve. Mudou de um
   lado, muda do outro, no mesmo commit. O chrome ao redor pode ser redesenhado à
   vontade; a folha branca, não.
2. **Formatar não escreve.** Nenhum botão de formatação insere texto no ato. A
   conversão muda o tipo e o rótulo; o texto continua sendo palavra por palavra o
   que o redator escreveu. Dispositivo criado por clique nasce vazio — a frase de
   espera é do CSS (`[data-cej-target]:empty`), não do documento.
3. **O rótulo mora fora do campo editável.** "Art. 1º", "I -", "CAPÍTULO 1 -" são
   `numberLabel`, desenhados num `<span>` ao lado do campo. Assim a segunda linha
   volta à margem, como no arquivo salvo.
4. **O cursor é a âncora.** Inserção acontece abaixo do campo com o cursor, não do
   item marcado na lista lateral. Botão que age sobre a seleção segura o foco com
   `onMouseDown={e => e.preventDefault()}` — e quem pergunta antes de agir lê o
   cursor no clique e o retém num `ref`, porque a caixa de diálogo leva o foco e
   desfaz a seleção antes que a resposta chegue.
5. **A hierarquia é ordinal.** Uma matiz só (`--color-rank`) em densidades graduadas,
   vinda de `utils/rank.ts`. Nunca uma cor por tipo de dispositivo.
6. **Nada de `alert`.** Recado vai para a barra de estado (`setNotice`), que se apaga
   sozinha. Caixa modal só quando há trabalho a perder.
7. **Tudo se desfaz.** Toda alteração passa por `utils/historico.ts`, que mantém uma
   pilha por aba; nenhuma operação destrói texto sem que `Ctrl+Z` o traga de volta.
   `registrar` **devolve o mesmo objeto quando o documento não mudou de fato**, e a
   marca de trabalho não salvo (`doc !== limpo`) depende disso: trocá-la por uma cópia
   nova acenderia a marca em toda perda de foco, altere ela o texto ou não.
8. **ISO-8859-1 é o padrão de gravação**, porque os sistemas que recebem o arquivo
   são legados. UTF-8 é opção, não default.
9. **A importação não perde conteúdo do ato.** Palavra que está no arquivo chega ao
   documento, em qualquer formato de entrada. Nenhum leitor pode ter caminho por onde
   um trecho de texto saia sem destino: onde há uma cadeia de condições que classifica
   texto, o último ramo é obrigatório e guarda o que sobrou. O que a folha desenha em
   vez de guardar — as aspas da citação, o `(NR)`, o rótulo — mora numa marca do bloco,
   e volta no arquivo salvo. `src/parser/importacaoSemPerda.test.ts` afere a conta
   sobre os arquivos de `docs/file-tests/`.

   E **também não inventa**: parte que o arquivo não traz nasce vazia, nunca
   preenchida por um ato de exemplo. Havia valores de reserva que davam a quem
   importasse o que não é ato (uma exposição de motivos, um fragmento) um decreto de
   mentira, com número, data e signatário que ninguém escreveu, pronto para ser salvo.
   Campo vazio a folha resolve sozinha, pelo CSS; identidade de ato inventada, não.
10. **Uma folha por janela.** Vários atos ficam abertos, um por aba, mas só um
   `EditorCanvas` está montado: a aba inativa vive num registro (`Aba`), nunca no DOM.
   É essa escolha que sustenta todas as consultas globais de que o editor depende —
   `focusEditableTarget`, `currentDoc`, a navegação por âncora e os `id="block-…"` são
   todos primeira ocorrência no documento inteiro. Duas folhas montadas duplicariam
   `data-cej-target`, e o campo com o foco passaria a ser devolvido ao **documento
   errado**. Quem um dia quiser folha dividida derruba este invariante primeiro, e
   tudo o que se apoia nele junto.

   Corolário que já custou caro: **trocar de aba desmonta a folha**, e o campo só
   devolve o texto ao documento quando perde o foco. Por isso `ativarAba` chama
   `currentDoc()` antes de tudo. Não é zelo — `Ctrl+Tab` troca de aba **sem** tirar o
   foco do campo, de modo que não há `blur` para salvar a frase em curso.
11. **A remissão entre arquivos é caminho relativo, e é gravada letra por letra.** No
   editor ela é apenas um caminho entre arquivos da pasta de trabalho; só vira endereço
   da web quando a árvore é publicada. Nada a reescreve — nem ao abrir, nem ao salvar,
   nem ao desenhar. `App.hrefDaEscolha` é o **único** lugar em que uma escolha vira
   `href`, e é lá que `relativizar` entra. Absolutizar caminho ao salvar quebraria o
   ato publicado e é o defeito que este invariante existe para impedir.

   Corolário: **só o aplicativo de mesa conhece a pasta de um arquivo.** O navegador
   nunca a revela — nem pelo `<input type=file>`, nem pelo handle da File System Access.
   Por isso a recusa na web é outra ("precisa do aplicativo de mesa"), e não "salve o
   ato": mandar salvar destravaria nada, e o redator tentaria de novo, mais forte.
12. **O endereço do dispositivo se cria sozinho, e depois não se reescreve.** Todo ato
   que entra no editor passa por `ancorarDispositivos`: cada dispositivo ganha o ponto
   de ancoragem que a posição dele determina, no padrão de nomes do Planalto
   (`art5§1ii`). Duas metades, e as duas obrigatórias:

   **Só se cria o que é certo.** Rótulo que não se lê, cadeia com um degrau perdido,
   nome já tomado por outro dispositivo, artigo que recomeça a série (porque é artigo
   *citado* de outro ato) — em qualquer desses casos o dispositivo fica **sem**
   endereço. Endereço errado é pior que endereço nenhum: a remissão leva ao dispositivo
   trocado e nada denuncia. O desempate por sufixo existe só onde o redator marca a
   âncora à mão (`createAnchorName`), porque ali há alguém decidindo.

   **Há dois donos de endereço, e a diferença governa tudo.** O `<a name>` que mora no
   **conteúdo** do dispositivo veio do arquivo: é o endereço que as remissões já
   publicadas citam, e nada neste programa o reescreve. O `linkName` é endereço que o
   editor **derivou da posição** — e derivado da posição ele volta a ser sempre que a
   posição muda. Por isso `renumerarDispositivos` apaga todo `linkName` e refaz a conta:
   deixar o antigo faria o dispositivo rotulado "Art. 3º" sair do arquivo com
   `<a name="art2">`, e quem citasse `#art2` cairia no artigo errado.

   Refazer é do **ato inteiro**, nunca só dos dispositivos renumerados: "I -" continua
   "I -" quando o artigo passa de 1º a 2º, de modo que o inciso não entra na conta da
   renumeração e ficaria endereçado em `art1i` sob um artigo que agora é `art2`. Endereço
   é a cadeia inteira — quem move o pai move os filhos.

   Corolário: **quem entrega um ato a outra janela entrega-o endereçado.** A janela nova
   não relê o arquivo: ela recupera o rascunho tal como foi gravado. Um caminho de
   entrada que grave o rascunho antes de `ancorarDispositivos` cria o único ato do
   programa sem endereço de dispositivo — e ninguém percebe, porque a folha não desenha
   endereço automático.

   Corolário: **cópia não leva endereço.** Duplicar um dispositivo limpa o `linkName` e
   as âncoras do conteúdo (`semPontosDeAncoragem`). Dois `<a name="art5">` no mesmo
   arquivo não acusam nada, e o navegador para no primeiro — metade das remissões passa a
   levar ao dispositivo errado.
13. **A citação do ato alterado é uma região, não um parágrafo.** As aspas abrem no
   primeiro dispositivo citado e fecham no último; o que corre entre elas — inciso,
   alínea, item, omissis, título — é texto de **outro** ato, e vale por citação tanto
   quanto as pontas. O arquivo só marca as pontas, e é `preencherCitacoes` que deduz o
   meio, em toda importação e em toda edição que reparta ou marque dispositivo.

   Daí saem três coisas que precisam concordar: o recuo de 80px da folha, os dois
   `<blockquote>` do arquivo salvo e a ausência de endereço automático (invariante 12) —
   as três valem para a citação inteira. Enquanto a marca era o tipo `ALTERACAO` de cada
   parágrafo com aspas, a citação chegava serrilhada: o artigo citado recuado, o inciso
   dele na margem do ato alterador, e cada linha com um par de aspas que o ato não tem.

   **A tabela citada não se recolhe**: dois recuos a espremeriam para fora da folha. O
   anexo citado é feito delas, e as aspas ficam nos parágrafos que a cercam.

## Como o código é escrito

- Comentários e identificadores de domínio em **português**. `numberLabel`,
  `blockTarget` e afins ficam em inglês por serem termos de programa; "dispositivo",
  "agrupador", "epígrafe" e "remissão" são termos do ofício e não se traduzem.
- Comentário explica **por que**, não o que. O código já diz o que faz; o que se
  perde é a razão — em geral um defeito real que a solução evita. Ver os cabeçalhos
  de `utils/richText.ts` e `utils/blockTypes.ts` para o tom.
- Nada de código morto, `console.log` esquecido ou `TODO` sem dono.
- Texto de interface em português, na língua do ato — nunca jargão de programa.

## Testes

`vitest`, arquivos `*.test.ts` ao lado do que testam. Merece teste o que é regra de
domínio: numeração, conversão de tipo, rótulos canônicos, encoding, serialização,
âncoras. O nome do teste é uma frase que descreve a regra, não o método:

```ts
it('passa a cardinal com ponto do décimo artigo em diante (LC 95/1998, art. 10, II)', …)
```

**O teste importa o módulo; nunca reescreve o que ele faz.** O antigo
`useHistory.test.ts` declarava dentro de si uma classe `HistoryManager` que repetia a
lógica da pilha e testava *essa cópia* — a suíte ficava verde sem tocar uma linha do
código que roda, e a regra de identidade de que a marca de "não salvo" depende não tinha
teste algum. É o mesmo defeito que a skill `arquivo-planalto` registra sobre o segundo
leitor de HTML por expressão regular. Ao encontrar um teste assim, o conserto é apagar a
cópia e importar o módulo.

## A prova de abertura

`docs/file-tests/` guarda arquivos de verdade — um RTF da CEJ, um `.docx`, dois `.doc`
binários do Word (a TIPI, com 13 MB, e a MPV 1.286/2024 redigida na CEJ) e uma página
publicada no Planalto. **Toda tarefa termina abrindo os cinco no programa rodando**,
inclusive a tarefa que não encostou no
parser: defeito de importação costuma aparecer longe do módulo que o causou.

`src/parser/importacaoSemPerda.test.ts` faz a conta por palavra nos cinco arquivos
e falha quando algo do arquivo não chega ao ato. Ele **não** substitui a prova:
não vê cursor, foco nem folha. Serve para que a perda não dependa de alguém se lembrar
de contar.

Três perguntas, nesta ordem:

1. **Abriu?** O tipo de arquivo foi reconhecido e o ato apareceu na folha — ou, quando
   o formato não é aceito, a recusa disse ao redator o que fazer em seguida.
2. **Perdeu informação?** Conte antes e depois: dispositivos, palavras, tabelas,
   remissões (`<a href>`), âncoras (`<a name>`) e acentos. Perda é **bloqueante**:
   acione um agente para depurar e corrigir até a conta fechar, e não entregue a
   tarefa com informação perdida.
3. **A estrutura saiu certa?** Cada dispositivo com seu tipo e seu rótulo, epígrafe e
   ementa nos seus campos, tabela como tabela, remissão clicável e âncora no lugar.

O gabarito — quanto cada arquivo tem de dispositivo, palavra, tabela, remissão e
âncora — e o roteiro para abrir os arquivos sem o seletor do sistema estão na skill
`arquivo-planalto`. Lá também ficam os **débitos já anotados**: eles são tarefa
própria, não se resolvem de passagem, mas também não desculpam perda nova. Número que
piora em relação ao gabarito é defeito da tarefa em curso.

## Depois de cada tarefa

Antes de dar um trabalho por encerrado, registre o que ele ensinou — neste arquivo ou
na skill correspondente. É parte da tarefa, não um extra.

Merece registro:

- uma **decisão** e a razão dela, sobretudo quando duas soluções eram defensáveis;
- uma **armadilha** que custou tempo e voltaria a custar;
- uma **regra nova** que passa a valer daqui em diante;
- uma **divergência** conhecida entre a norma e o que o programa faz;
- uma **lacuna** deixada de propósito, com o motivo.

Não registre o que foi feito: isso é o histórico do Git, e uma lista de tarefas
cumpridas envelhece em uma semana. Registre o que seria preciso redescobrir. O porquê
de uma linha de código mora no comentário ao lado dela; aqui fica só o que atravessa
arquivos ou o que o código sozinho não conta.

| o que se aprendeu | onde vai |
| :-- | :-- |
| regra que vale para o programa inteiro | os invariantes, acima |
| regra de técnica legislativa, divergência com a norma, lacuna | `redacao-normativa` |
| comportamento de interface, texto que o usuário lê | `usabilidade-normativa` |
| formato do arquivo, codificação, ida e volta | `arquivo-planalto` |
| tipo de dispositivo, numeração, conversão | `dispositivos-e-numeracao` |

Apague o que deixou de ser verdade no mesmo commit em que deixar. Documento que mente
é pior que documento que falta: o próximo a ler não tem como saber qual das duas coisas
está lendo.

## Referência normativa

`docs/refs/` traz o **Decreto nº 12.002, de 22 de abril de 2024** (PDF) e uma
extração em texto para busca (`decreto-12002-2024.txt`). É ele, com a LC 95/1998,
que define o que este editor considera certo. A skill `redacao-normativa` traduz
suas regras para o código, artigo por artigo — consulte-a antes de mexer em
numeração, estrutura, alteração de atos ou validação.

## Skills do projeto

| skill | quando |
| :-- | :-- |
| `redacao-normativa` | numeração, estrutura, alteração, omissis, validação |
| `usabilidade-normativa` | qualquer coisa que o técnico normativo veja ou clique |
| `arquivo-planalto` | importar, exportar, encoding, fidelidade da folha, prova de abertura |
| `dispositivos-e-numeracao` | criar ou mudar tipo de dispositivo ponta a ponta |
