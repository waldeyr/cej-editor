import React from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { EditorCanvas } from './EditorCanvas';
import { LegislativeDocument } from '../types/legislative';

afterEach(cleanup);

/*
 * O jsdom não traz `CSS.escape`, e a folha o usa para achar o campo que recebe o
 * cursor depois de um Del ou Backspace. O navegador traz; aqui basta uma versão
 * que devolva o endereço inalterado, já que os endereços não têm aspas.
 */
if (typeof CSS === 'undefined' || typeof CSS.escape !== 'function') {
  Object.assign(globalThis, { CSS: { escape: (valor: string) => valor } });
}

/**
 * Documento mínimo, com só os campos obrigatórios da interface. Cada teste
 * sobrepõe o que precisa por cima dele.
 */
const baseDoc = (overrides: Partial<LegislativeDocument> = {}): LegislativeDocument => ({
  title: 'DECRETO Nº 1, DE 1 DE JANEIRO DE 2026',
  epigrafe: 'DECRETO Nº 1, DE 1 DE JANEIRO DE 2026',
  ementa: 'Dispõe sobre alguma coisa.',
  preambulo: 'O PRESIDENTE DA REPÚBLICA...',
  ordemExecucao: 'DECRETA:',
  blocks: [],
  fecho: '',
  assinaturas: [],
  ...overrides,
});

const noop = () => {};

const renderCanvas = (
  doc: LegislativeDocument,
  overrides: Partial<React.ComponentProps<typeof EditorCanvas>> = {}
) =>
  render(
    <EditorCanvas
      doc={doc}
      onUpdateDoc={noop}
      onUpdateStructure={noop}
      onSelectBlock={noop}
      issues={[]}
      onNavigateAnchor={noop}
      onInsertAnchor={noop}
      onInsertLink={noop}
      onStrikethrough={noop}
      {...overrides}
    />
  );

describe('EditorCanvas — avisos preliminares', () => {
  it('mostra o link padrão de Vigência quando a ementa existe e não há aviso preliminar salvo', () => {
    const doc = baseDoc();
    const { container } = renderCanvas(doc);

    const bloco = container.querySelector('#block-avisosPreliminares');
    expect(bloco).toBeTruthy();
    const link = bloco?.querySelector('a[href="#art1"]');
    expect(link?.textContent).toBe('Vigência');
  });

  it('clicar no bloco chama onSelectBlock com "avisosPreliminares"', () => {
    const doc = baseDoc();
    const onSelectBlock = vi.fn();
    const { container } = renderCanvas(doc, { onSelectBlock });

    const bloco = container.querySelector('#block-avisosPreliminares') as HTMLElement;
    fireEvent.click(bloco);

    expect(onSelectBlock).toHaveBeenCalledWith('avisosPreliminares');
  });

  it('o botão de lixeira apaga o aviso preliminar (avisosPreliminares vira string vazia)', () => {
    const doc = baseDoc({ avisosPreliminares: '<a href="#art1">Vigência</a>' });
    const onUpdateDoc = vi.fn();
    const { container } = renderCanvas(doc, { onUpdateDoc });

    const bloco = container.querySelector('#block-avisosPreliminares') as HTMLElement;
    const excluir = bloco.querySelector('button[title="Excluir Aviso preliminar"]') as HTMLElement;
    expect(excluir).toBeTruthy();
    fireEvent.click(excluir);

    expect(onUpdateDoc).toHaveBeenCalledTimes(1);
    expect(onUpdateDoc).toHaveBeenCalledWith(expect.objectContaining({ avisosPreliminares: '' }));
    // O resto do documento continua intacto, e não só o campo apagado.
    expect(onUpdateDoc.mock.calls[0][0].ementa).toBe(doc.ementa);
  });

  it('editar o conteúdo e sair do campo (blur) grava o novo HTML em avisosPreliminares', () => {
    const doc = baseDoc();
    const onUpdateDoc = vi.fn();
    const { container } = renderCanvas(doc, { onUpdateDoc });

    const campo = container.querySelector(
      '[aria-label="Links do ato"]'
    ) as HTMLElement;
    expect(campo).toBeTruthy();

    campo.innerHTML = 'Texto compilado';
    fireEvent.blur(campo);

    expect(onUpdateDoc).toHaveBeenCalledTimes(1);
    expect(onUpdateDoc).toHaveBeenCalledWith(
      expect.objectContaining({ avisosPreliminares: 'Texto compilado' })
    );
  });
});

describe('EditorCanvas — partes fixas já existentes (regressão)', () => {
  it('renderiza a ementa e o clique nela chama onSelectBlock com "ementa"', () => {
    const doc = baseDoc();
    const onSelectBlock = vi.fn();
    const { container } = renderCanvas(doc, { onSelectBlock });

    const bloco = container.querySelector('#block-ementa') as HTMLElement;
    expect(bloco).toBeTruthy();
    expect(bloco.textContent).toContain('Dispõe sobre alguma coisa.');

    fireEvent.click(bloco);
    expect(onSelectBlock).toHaveBeenCalledWith('ementa');
  });

  it('renderiza a epígrafe e o clique nela chama onSelectBlock com "epigrafe"', () => {
    const doc = baseDoc();
    const onSelectBlock = vi.fn();
    const { container } = renderCanvas(doc, { onSelectBlock });

    const bloco = container.querySelector('#block-epigrafe') as HTMLElement;
    expect(bloco).toBeTruthy();
    expect(bloco.textContent).toContain('DECRETO Nº 1, DE 1 DE JANEIRO DE 2026');

    fireEvent.click(bloco);
    expect(onSelectBlock).toHaveBeenCalledWith('epigrafe');
  });
});

describe('EditorCanvas — lista de dispositivos', () => {
  it('renderiza um bloco ARTIGO com o rótulo e o conteúdo', () => {
    const doc = baseDoc({
      blocks: [
        {
          id: 'art-1',
          type: 'ARTIGO',
          numberLabel: 'Art. 1º',
          content: 'Fica instituído o programa.',
          rawText: 'Fica instituído o programa.',
        },
      ],
    });

    const { container } = renderCanvas(doc);

    const bloco = container.querySelector('#block-art-1') as HTMLElement;
    expect(bloco).toBeTruthy();
    expect(bloco.textContent).toContain('Art. 1º');
    expect(bloco.textContent).toContain('Fica instituído o programa.');
  });
});

describe('EditorCanvas — melhorias de assinaturas, tachados e links', () => {
  it('renderiza assinaturas com fonte normal e sem classe font-bold', () => {
    const doc = baseDoc({ assinaturas: ['LUIZ INÁCIO LULA DA SILVA'] });
    const { container } = renderCanvas(doc);
    const containerAssinaturas = container.querySelector('.mt-4.text-\\[10pt\\]');
    expect(containerAssinaturas).toBeTruthy();
    expect(containerAssinaturas?.className).toContain('font-normal');
    expect(containerAssinaturas?.className).not.toContain('font-bold');
  });

  it('aplica espaçamento reduzido (py-0.5) em dispositivos com identificadorTachado', () => {
    const doc = baseDoc({
      blocks: [
        {
          id: 'b-tachado',
          type: 'ARTIGO',
          numberLabel: 'Art. 1º',
          content: 'Texto revogado.',
          rawText: 'Texto revogado.',
          identificadorTachado: true,
        },
        {
          id: 'b-normal',
          type: 'ARTIGO',
          numberLabel: 'Art. 1º',
          content: 'Texto vigente.',
          rawText: 'Texto vigente.',
        },
      ],
    });
    const { container } = renderCanvas(doc);
    const blocoTachado = container.querySelector('#block-b-tachado');
    const blocoNormal = container.querySelector('#block-b-normal');

    expect(blocoTachado?.className).toContain('py-0.5');
    expect(blocoTachado?.className).not.toContain('py-[7px]');
    expect(blocoNormal?.className).toContain('py-[7px]');
  });

  it('exibe opção "Abrir arquivo" no menu de contexto ao clicar com botão direito sobre link para arquivo', () => {
    const onOpenFileLink = vi.fn();
    const doc = baseDoc({
      blocks: [
        {
          id: 'b1',
          type: 'ARTIGO',
          numberLabel: 'Art. 1º',
          content: '<a href="../../2025/Lei/L15141.htm#art217">Lei nº 15.141</a>',
          rawText: 'Lei nº 15.141',
        },
      ],
    });
    const { container } = renderCanvas(doc, { onOpenFileLink });
    const link = container.querySelector('a[href*="L15141.htm"]') as HTMLAnchorElement;
    expect(link).toBeTruthy();

    fireEvent.contextMenu(link);

    const botaoAbrir = document.body.querySelector('button[aria-label="Abrir arquivo"]') as HTMLButtonElement;
    expect(botaoAbrir).toBeTruthy();
    fireEvent.click(botaoAbrir);
    expect(onOpenFileLink).toHaveBeenCalledWith('../../2025/Lei/L15141.htm#art217');
  });
});

describe('EditorCanvas — dica tipográfica no rodapé', () => {
  it('informa a família e o corpo efetivos ao passar sobre texto editável', () => {
    const onTextStyleChange = vi.fn();
    const doc = baseDoc({
      blocks: [
        {
          id: 'art-estilo',
          type: 'ARTIGO',
          numberLabel: 'Art. 1º',
          content: '<span style="font-family: Georgia; font-size: 12pt">Texto destacado.</span>',
          rawText: 'Texto destacado.',
        },
      ],
    });
    const { container } = renderCanvas(doc, { onTextStyleChange });

    fireEvent.mouseOver(container.querySelector('#block-art-estilo span[style]') as HTMLElement);

    expect(onTextStyleChange).toHaveBeenLastCalledWith({ family: 'Georgia', size: '12 pt' });
  });

  it('limpa a dica quando o ponteiro sai da folha', () => {
    const onTextStyleChange = vi.fn();
    const { container } = renderCanvas(baseDoc(), { onTextStyleChange });

    fireEvent.mouseLeave(container.querySelector('.folha') as HTMLElement);

    expect(onTextStyleChange).toHaveBeenLastCalledWith(undefined);
  });
});

describe('EditorCanvas — edição do rótulo do dispositivo', () => {
  /*
   * O rótulo editado à mão muda o endereço do dispositivo, e o endereço
   * derivado da posição (`linkName`) é o que precisa ser refeito: gravar só o
   * novo rótulo deixaria o dispositivo agora rotulado "Art. 2º" saindo do
   * arquivo com `<a name="art1">` (invariante 12).
   */
  it('apaga o endereço derivado e passa pela renumeração ao gravar o rótulo editado', () => {
    const onUpdateStructure = vi.fn();
    const onUpdateDoc = vi.fn();
    const doc = baseDoc({
      blocks: [
        {
          id: 'b1',
          type: 'ARTIGO',
          numberLabel: 'Art. 1º',
          content: 'Fica instituído o programa.',
          rawText: 'Fica instituído o programa.',
          linkName: 'art1',
        },
      ],
    });

    const { container } = renderCanvas(doc, { onUpdateStructure, onUpdateDoc });
    const rotulo = container.querySelector('span[title="Clique para editar a numeração"]') as HTMLElement;
    expect(rotulo).toBeTruthy();
    fireEvent.click(rotulo);

    const campo = container.querySelector('input[aria-label="Numeração do dispositivo"]') as HTMLInputElement;
    expect(campo).toBeTruthy();
    fireEvent.change(campo, { target: { value: 'Art. 2º' } });
    fireEvent.keyDown(campo, { key: 'Enter' });

    expect(onUpdateDoc).not.toHaveBeenCalled();
    expect(onUpdateStructure).toHaveBeenCalledTimes(1);
    const [proximo] = onUpdateStructure.mock.calls[0];
    expect(proximo.blocks[0].numberLabel).toBe('Art. 2º');
    expect(proximo.blocks[0].linkName).toBeUndefined();
  });
});

/*
 * Apagar com Delete e Backspace. O teclado é o que se testa aqui: o navegador
 * edita o campo com o foco, e a folha decide o que sai do ato quando a seleção
 * ou a linha pedem isso. Cada caso diz uma regra do redator, não um método.
 */
describe('EditorCanvas — apagar com Delete e Backspace', () => {
  const ato = () =>
    baseDoc({
      blocks: [
        { id: 'art1', type: 'ARTIGO', numberLabel: 'Art. 1º', content: 'Fica instituído.', rawText: 'Fica instituído.' },
        { id: 'inc', type: 'INCISO', numberLabel: 'I -', content: 'Primeiro inciso.', rawText: 'Primeiro inciso.' },
        { id: 'art2', type: 'ARTIGO', numberLabel: 'Art. 2º', content: '', rawText: '' },
        { id: 'art3', type: 'ARTIGO', numberLabel: 'Art. 3º', content: 'Terceiro.', rawText: 'Terceiro.' },
      ],
    });

  const campoDe = (container: HTMLElement, id: string) =>
    container.querySelector<HTMLElement>(`[data-cej-target="block:${id}"]`)!;

  /** Primeiro nó de texto dentro do campo — onde o arrastar do mouse costuma ancorar. */
  const textoDe = (campo: HTMLElement): Text => {
    const walker = document.createTreeWalker(campo, NodeFilter.SHOW_TEXT);
    walker.nextNode();
    return walker.currentNode as Text;
  };

  const selecionar = (inicio: Node, inicioOffset: number, fim: Node, fimOffset: number) => {
    const range = document.createRange();
    range.setStart(inicio, inicioOffset);
    range.setEnd(fim, fimOffset);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
  };

  const recolherNo = (campo: HTMLElement) => {
    const range = document.createRange();
    range.selectNodeContents(campo);
    range.collapse(true);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
  };

  const idsDo = (doc: LegislativeDocument) => doc.blocks.map((bloco) => bloco.id);

  beforeEach(() => {
    window.getSelection()?.removeAllRanges();
  });

  it('Backspace numa linha vazia tira o dispositivo do ato', () => {
    const onUpdateStructure = vi.fn();
    const { container } = renderCanvas(ato(), { onUpdateStructure });
    const campo = campoDe(container, 'art2');
    recolherNo(campo);

    fireEvent.keyDown(campo, { key: 'Backspace' });

    expect(onUpdateStructure).toHaveBeenCalledTimes(1);
    expect(idsDo(onUpdateStructure.mock.calls[0][0])).toEqual(['art1', 'inc', 'art3']);
  });

  it('Del numa linha vazia também a tira do ato', () => {
    const onUpdateStructure = vi.fn();
    const { container } = renderCanvas(ato(), { onUpdateStructure });
    const campo = campoDe(container, 'art2');
    recolherNo(campo);

    fireEvent.keyDown(campo, { key: 'Delete' });

    expect(idsDo(onUpdateStructure.mock.calls[0][0])).toEqual(['art1', 'inc', 'art3']);
  });

  it('Backspace numa linha com texto é do navegador: nada sai do ato', () => {
    const onUpdateStructure = vi.fn();
    const onUpdateDoc = vi.fn();
    const { container } = renderCanvas(ato(), { onUpdateStructure, onUpdateDoc });
    const campo = campoDe(container, 'art1');
    recolherNo(campo);

    const naoCancelado = fireEvent.keyDown(campo, { key: 'Backspace' });

    expect(naoCancelado).toBe(true);
    expect(onUpdateStructure).not.toHaveBeenCalled();
    expect(onUpdateDoc).not.toHaveBeenCalled();
  });

  it('Backspace na caixa de numeração do rótulo não apaga o dispositivo', () => {
    const onUpdateStructure = vi.fn();
    const { container } = renderCanvas(ato(), { onUpdateStructure });
    fireEvent.click(container.querySelector<HTMLElement>('#block-art2 span[title="Clique para editar a numeração"]')!);
    const caixa = container.querySelector<HTMLInputElement>('input[aria-label="Numeração do dispositivo"]')!;

    fireEvent.keyDown(caixa, { key: 'Backspace' });

    expect(onUpdateStructure).not.toHaveBeenCalled();
  });

  it('uma seleção que atravessa dispositivos apaga o trecho e as linhas que ele consumiu', () => {
    const onUpdateStructure = vi.fn();
    const { container } = renderCanvas(ato(), { onUpdateStructure });
    selecionar(textoDe(campoDe(container, 'art1')), 5, textoDe(campoDe(container, 'art3')), 3);

    fireEvent.keyDown(campoDe(container, 'art1'), { key: 'Delete' });

    expect(onUpdateStructure).toHaveBeenCalledTimes(1);
    const proximo: LegislativeDocument = onUpdateStructure.mock.calls[0][0];
    // "inc" foi apagado por inteiro e o vazio "art2" ficou entre as pontas: os dois saem.
    expect(idsDo(proximo)).toEqual(['art1', 'art3']);
    expect(proximo.blocks[0].content).toBe('Fica ');
    expect(proximo.blocks[1].content).toBe('ceiro.');
  });

  it('um trecho que cobre um dispositivo inteiro deixa a linha vazia, sem tirá-la do ato', () => {
    const onUpdateStructure = vi.fn();
    const onUpdateDoc = vi.fn();
    const { container } = renderCanvas(ato(), { onUpdateStructure, onUpdateDoc });
    const campo = campoDe(container, 'art1');
    selecionar(textoDe(campo), 0, textoDe(campo), textoDe(campo).length);

    fireEvent.keyDown(campo, { key: 'Backspace' });

    expect(onUpdateStructure).not.toHaveBeenCalled();
    expect(onUpdateDoc).toHaveBeenCalledTimes(1);
    const proximo: LegislativeDocument = onUpdateDoc.mock.calls[0][0];
    expect(proximo.blocks.find((bloco) => bloco.id === 'art1')?.content).toBe('');
  });

  it('o triplo clique que sai do campo esvazia a linha, e ela continua no ato', () => {
    const onUpdateStructure = vi.fn();
    const onUpdateDoc = vi.fn();
    const { container } = renderCanvas(ato(), { onUpdateStructure, onUpdateDoc });
    const campo = campoDe(container, 'art1');
    selecionar(textoDe(campo), 0, campoDe(container, 'inc'), 0);

    fireEvent.keyDown(campo, { key: 'Delete' });

    expect(onUpdateStructure).not.toHaveBeenCalled();
    const proximo: LegislativeDocument = onUpdateDoc.mock.calls[0][0];
    expect(proximo.blocks.find((bloco) => bloco.id === 'art1')?.content).toBe('');
    expect(proximo.blocks.find((bloco) => bloco.id === 'inc')?.content).toBe('Primeiro inciso.');
  });

  it('a lixeira da barra do dispositivo o tira do ato, com o texto que ele tiver', () => {
    const onUpdateStructure = vi.fn();
    const { container } = renderCanvas(ato(), { onUpdateStructure });

    fireEvent.click(
      container.querySelector<HTMLElement>('#block-inc button[title="Excluir este dispositivo do ato (Ctrl+Z desfaz)"]')!
    );

    expect(idsDo(onUpdateStructure.mock.calls[0][0])).toEqual(['art1', 'art2', 'art3']);
  });
});
