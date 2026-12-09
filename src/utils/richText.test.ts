import { describe, it, expect, beforeEach } from 'vitest';
import {
  applyInlineFormat,
  campoSemTexto,
  camposVaziosEntre,
  deleteSegments,
  EditableSegment,
  getEditableSegments,
  selecaoEstaNoCampo,
} from './richText';
import { EDITABLE_TARGET_ATTR } from './docTargets';

/** Um campo editável da folha, com o endereço que o canvas lhe daria. */
function campo(html: string, target: string): HTMLElement {
  const element = document.createElement('div');
  element.setAttribute(EDITABLE_TARGET_ATTR, target);
  element.innerHTML = html;
  document.body.appendChild(element);
  return element;
}

function segmento(element: HTMLElement, range: Range): EditableSegment {
  return { element, target: element.getAttribute(EDITABLE_TARGET_ATTR)!, range };
}

/** Último nó de texto do campo, onde a seleção arrastada termina. */
function ultimoTexto(element: HTMLElement): Text {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let last: Text | null = null;
  while (walker.nextNode()) last = walker.currentNode as Text;
  return last!;
}

function primeiroTexto(element: HTMLElement): Text {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  walker.nextNode();
  return walker.currentNode as Text;
}

describe('tachado sobre o dispositivo inteiro', () => {
  /*
   * A seleção arrastada com o mouse ancora nos nós de texto — `("Fica…", 0)` —
   * e não no elemento do campo. Para o DOM são pontos de fronteira distintos;
   * para o redator é o mesmo gesto de selecionar o dispositivo inteiro, e é o
   * gesto que manda o tachado abranger também o rótulo ("Art. 2º"), fora do
   * campo. Comparar fronteiras deixava o rótulo sem risco justamente no caso
   * mais comum.
   */
  it('reconhece o campo inteiro quando a seleção ancora nos nós de texto', () => {
    const element = campo('<b>Fica</b> revogado o cargo.', 'block:b1');
    const range = document.createRange();
    range.setStart(primeiroTexto(element), 0);
    const fim = ultimoTexto(element);
    range.setEnd(fim, fim.length);

    const result = applyInlineFormat([segmento(element, range)], 'strikethrough');

    expect(result.applied).toBe(true);
    expect(result.fullyCoveredTargets).toEqual(['block:b1']);
  });

  it('reconhece o campo inteiro também com as fronteiras no elemento', () => {
    const element = campo('Fica revogado o cargo.', 'block:b2');
    const range = document.createRange();
    range.selectNodeContents(element);

    const result = applyInlineFormat([segmento(element, range)], 'strikethrough');

    expect(result.fullyCoveredTargets).toEqual(['block:b2']);
  });

  it('reconhece o caput inteiro quando os nós formatados fragmentam a seleção', () => {
    const element = campo('<b>Fica</b>&nbsp;revogado o cargo.', 'block:b2-formatado');
    const range = document.createRange();
    range.setStart(primeiroTexto(element), 0);
    const fim = ultimoTexto(element);
    range.setEnd(fim, fim.length);

    const result = applyInlineFormat([segmento(element, range)], 'strikethrough');

    expect(result.fullyCoveredTargets).toEqual(['block:b2-formatado']);
  });

  it('não confunde um trecho do texto com o dispositivo inteiro', () => {
    const element = campo('Fica revogado o cargo.', 'block:b3');
    const texto = primeiroTexto(element);
    const range = document.createRange();
    range.setStart(texto, 5);
    range.setEnd(texto, 13);

    const result = applyInlineFormat([segmento(element, range)], 'strikethrough');

    expect(result.applied).toBe(true);
    expect(result.fullyCoveredTargets).toEqual([]);
  });

  /*
   * O espaço que sobra na ponta da seleção não é texto do dispositivo que
   * ficou de fora — largar a seleção um caractere antes do fim não pode
   * desfazer o gesto.
   */
  it('tolera o espaço em branco que a seleção deixa nas pontas', () => {
    const element = campo('Fica revogado o cargo. ', 'block:b4');
    const texto = primeiroTexto(element);
    const range = document.createRange();
    range.setStart(texto, 0);
    range.setEnd(texto, texto.length - 1);

    const result = applyInlineFormat([segmento(element, range)], 'strikethrough');

    expect(result.fullyCoveredTargets).toEqual(['block:b4']);
  });
});

/** Seleciona entre dois pontos do DOM, como faria o arrastar do mouse. */
function selecionar(inicio: Node, inicioOffset: number, fim: Node, fimOffset: number): void {
  const range = document.createRange();
  range.setStart(inicio, inicioOffset);
  range.setEnd(fim, fimOffset);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
}

describe('campo de dispositivo que está vazio', () => {
  it('um campo com só <br>, que o navegador deixa ao apagar tudo, está vazio para o redator', () => {
    expect(campoSemTexto(campo('<br>', 'block:x'))).toBe(true);
  });

  it('espaços e espaços não separáveis não são texto', () => {
    expect(campoSemTexto(campo('&nbsp; &nbsp;', 'block:x'))).toBe(true);
  });

  it('a âncora vazia que endereça o dispositivo não é texto', () => {
    expect(campoSemTexto(campo('<a name="art1"></a>', 'block:x'))).toBe(true);
  });

  it('um campo com texto não está vazio', () => {
    expect(campoSemTexto(campo('Fica instituído.', 'block:x'))).toBe(false);
  });

  it('uma tabela não é vazia, ainda que as células estejam', () => {
    expect(campoSemTexto(campo('<table><tr><td></td></tr></table>', 'block:x'))).toBe(false);
  });
});

describe('seleção que atravessa a folha', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('inclui o dispositivo vazio que fica entre as pontas, e só ele', () => {
    const a = campo('Um.', 'block:a');
    campo('', 'block:b');
    const c = campo('Três.', 'block:c');
    selecionar(a.firstChild!, 0, c.firstChild!, 2);

    expect(camposVaziosEntre(getEditableSegments())).toEqual(['block:b']);
  });

  it('deixa de fora o vazio que vem depois do fim da seleção: é outra linha', () => {
    const a = campo('Um.', 'block:a');
    const c = campo('Dois.', 'block:c');
    campo('', 'block:b');
    selecionar(a.firstChild!, 0, c.firstChild!, 4);

    expect(camposVaziosEntre(getEditableSegments())).toEqual([]);
  });

  it('deixa de fora o vazio que vem antes do começo da seleção', () => {
    campo('', 'block:b');
    const a = campo('Um.', 'block:a');
    const c = campo('Dois.', 'block:c');
    selecionar(a.firstChild!, 0, c.firstChild!, 4);

    expect(camposVaziosEntre(getEditableSegments())).toEqual([]);
  });

  it('uma seleção que cabe num campo só é deixada ao navegador', () => {
    const a = campo('Fica instituído o programa.', 'block:a');
    selecionar(a.firstChild!, 2, a.firstChild!, 8);

    expect(selecaoEstaNoCampo(getEditableSegments())).toBe(true);
  });

  it('uma seleção que começa no campo e termina fora dele não cabe nele', () => {
    const a = campo('Fica instituído o programa.', 'block:a');
    const folha = document.body;
    selecionar(a.firstChild!, 0, folha, folha.childNodes.length);

    const segmentos = getEditableSegments();
    expect(segmentos).toHaveLength(1);
    expect(selecaoEstaNoCampo(segmentos)).toBe(false);
  });

  it('a tabela parcialmente selecionada fica intacta, e o resto da seleção é apagado', () => {
    const tabela = campo('<table><tbody><tr><td>Um</td><td>Dois</td></tr></tbody></table>', 'block:t');
    const texto = campo('Fica o texto.', 'block:x');
    selecionar(tabela.querySelector('td')!.firstChild!, 0, texto.firstChild!, 6);

    deleteSegments(getEditableSegments());

    expect(tabela.innerHTML).toContain('<td>Um</td><td>Dois</td>');
    expect(texto.textContent).toBe(' texto.');
  });

  it('a tabela coberta por inteiro sai junto com o trecho', () => {
    const tabela = campo('<table><tbody><tr><td>Um</td></tr></tbody></table>', 'block:t');
    const texto = campo('Fica.', 'block:x');
    selecionar(tabela, 0, texto.firstChild!, 3);

    deleteSegments(getEditableSegments());

    expect(tabela.querySelector('table')).toBeNull();
  });
});
