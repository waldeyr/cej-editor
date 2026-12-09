import { describe, it, expect } from 'vitest';
import { BlockType, LegislativeBlock, LegislativeDocument } from '../types/legislative';
import { destinoDoCursor, removerDispositivos } from './remocao';
import { collectAnchorPoints } from './anchors';

const block = (partial: Partial<LegislativeBlock> & { id: string }): LegislativeBlock => ({
  type: 'TEXTO_LIVRE',
  content: '',
  rawText: '',
  ...partial,
});

const docWith = (...blocks: LegislativeBlock[]): LegislativeDocument => ({
  title: 'Ato',
  epigrafe: '',
  ementa: '',
  preambulo: '',
  ordemExecucao: 'DECRETA:',
  blocks,
  fecho: '',
  assinaturas: [],
});

const ids = (...lista: string[]) => new Set(lista);

const enderecos = (doc: LegislativeDocument) => doc.blocks.map((bloco) => bloco.linkName);

const dispositivo = (id: string, type: BlockType, numberLabel = '', linkName?: string) =>
  block({ id, type, numberLabel, content: `Texto de ${id}.`, rawText: `Texto de ${id}.`, linkName });

describe('remover dispositivos do ato', () => {
  it('tira do ato só os dispositivos pedidos, com o texto que tinham', () => {
    const doc = docWith(
      dispositivo('a1', 'ARTIGO', 'Art. 1º', 'art1'),
      dispositivo('a2', 'ARTIGO', 'Art. 2º', 'art2'),
      dispositivo('a3', 'ARTIGO', 'Art. 3º', 'art3')
    );

    const proximo = removerDispositivos(doc, ids('a2'));

    expect(proximo.blocks.map((bloco) => bloco.id)).toEqual(['a1', 'a3']);
  });

  it('devolve o mesmo documento quando nenhum dos dispositivos está no ato', () => {
    const doc = docWith(dispositivo('a1', 'ARTIGO', 'Art. 1º', 'art1'));

    expect(removerDispositivos(doc, ids('nao-existe'))).toBe(doc);
  });

  it('o inciso que passa a pender de outro artigo recebe o endereço do novo pai, e não guarda o antigo', () => {
    // Apagado o Art. 2º, o inciso I dele pende do Art. 1º: o "art2i" que trazia
    // passaria a apontar para um endereço que não existe mais.
    const doc = docWith(
      dispositivo('a1', 'ARTIGO', 'Art. 1º', 'art1'),
      dispositivo('a2', 'ARTIGO', 'Art. 2º', 'art2'),
      dispositivo('i2', 'INCISO', 'I -', 'art2i'),
      dispositivo('a3', 'ARTIGO', 'Art. 3º', 'art3')
    );

    const proximo = removerDispositivos(doc, ids('a2'));

    expect(enderecos(proximo)).toEqual(['art1', 'art1i', 'art3']);
  });

  it('o endereço que o arquivo trouxe dentro do conteúdo sobrevive ao corte do vizinho', () => {
    // Esse endereço é o que as remissões já publicadas citam; o editor não o reescreve.
    const doc = docWith(
      dispositivo('a1', 'ARTIGO', 'Art. 1º', 'art1'),
      block({
        id: 'a2',
        type: 'ARTIGO',
        numberLabel: 'Art. 2º',
        content: '<a name="cargos"></a>Ficam criados os cargos.',
        rawText: 'Ficam criados os cargos.',
      })
    );

    const proximo = removerDispositivos(doc, ids('a1'));

    expect(proximo.blocks[0].content).toContain('<a name="cargos"></a>');
    expect(collectAnchorPoints(proximo).map((ponto) => ponto.name)).toContain('cargos');
  });

  it('não aponta o que sobrou para o endereço do dispositivo que saiu', () => {
    const doc = docWith(
      dispositivo('a1', 'ARTIGO', 'Art. 1º', 'art1'),
      dispositivo('a2', 'ARTIGO', 'Art. 2º', 'art2')
    );

    const proximo = removerDispositivos(doc, ids('a1'));

    expect(collectAnchorPoints(proximo).map((ponto) => ponto.name)).not.toContain('art1');
    expect(enderecos(proximo)).toEqual(['art2']);
  });
});

describe('para onde vai o cursor quando um dispositivo sai', () => {
  const ato = docWith(
    dispositivo('a1', 'ARTIGO', 'Art. 1º'),
    dispositivo('a2', 'ARTIGO', 'Art. 2º'),
    dispositivo('a3', 'ARTIGO', 'Art. 3º')
  );

  it('o Backspace leva o cursor ao fim do dispositivo que vinha antes', () => {
    expect(destinoDoCursor(ato.blocks, ids('a2'), 'antes')).toEqual({ id: 'a1', onde: 'fim' });
  });

  it('o Del leva o cursor ao começo do dispositivo que vem depois', () => {
    expect(destinoDoCursor(ato.blocks, ids('a2'), 'depois')).toEqual({ id: 'a3', onde: 'inicio' });
  });

  it('sem nada antes, o Backspace cai no começo do que vem depois', () => {
    expect(destinoDoCursor(ato.blocks, ids('a1'), 'antes')).toEqual({ id: 'a2', onde: 'inicio' });
  });

  it('sem nada depois, o Del cai no fim do que vem antes', () => {
    expect(destinoDoCursor(ato.blocks, ids('a3'), 'depois')).toEqual({ id: 'a2', onde: 'fim' });
  });

  it('pula os dispositivos que saem junto com o escolhido', () => {
    expect(destinoDoCursor(ato.blocks, ids('a2', 'a3'), 'depois')).toEqual({ id: 'a1', onde: 'fim' });
  });

  it('não salta por cima das assinaturas enquanto houver dispositivo do mesmo lado', () => {
    // O primeiro dispositivo do anexo sai; o de cima é do corpo, e o cursor fica
    // no anexo, onde o redator estava.
    const doc = docWith(
      dispositivo('a1', 'ARTIGO', 'Art. 1º'),
      dispositivo('anx', 'ANEXO', 'ANEXO I'),
      dispositivo('c1', 'ARTIGO', 'Art. 1º')
    );

    expect(destinoDoCursor(doc.blocks, ids('anx'), 'antes')).toEqual({ id: 'c1', onde: 'inicio' });
  });

  it('atravessa o anexo só quando não há nada do lado em que o redator está', () => {
    const doc = docWith(
      dispositivo('a1', 'ARTIGO', 'Art. 1º'),
      dispositivo('anx', 'ANEXO', 'ANEXO I')
    );

    expect(destinoDoCursor(doc.blocks, ids('anx'), 'antes')).toEqual({ id: 'a1', onde: 'fim' });
  });

  it('pula a tabela: o cursor nunca cai dentro dela', () => {
    const doc = docWith(
      dispositivo('a1', 'ARTIGO', 'Art. 1º'),
      dispositivo('a2', 'ARTIGO', 'Art. 2º'),
      dispositivo('tab', 'TABELA'),
      dispositivo('a3', 'ARTIGO', 'Art. 3º')
    );

    expect(destinoDoCursor(doc.blocks, ids('a2'), 'depois')).toEqual({ id: 'a3', onde: 'inicio' });
    expect(destinoDoCursor(doc.blocks, ids('a3'), 'antes')).toEqual({ id: 'a2', onde: 'fim' });
  });

  it('não há para onde ir quando nada fica no ato', () => {
    const doc = docWith(dispositivo('a1', 'ARTIGO', 'Art. 1º'));

    expect(destinoDoCursor(doc.blocks, ids('a1'), 'antes')).toBeUndefined();
  });
});
