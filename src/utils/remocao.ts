import { LegislativeBlock, LegislativeDocument } from '../types/legislative';
import { inicioDoAnexo } from './blockTypes';
import { citacoesSemOsRemovidos } from './citacoes';
import { ancorarDispositivos } from './anchors';

/**
 * Tira dispositivos inteiros do ato.
 *
 * O que sai com eles é o que o redator apagou — o rótulo, o texto, o endereço
 * que o próprio dispositivo trazia. O que fica precisa continuar coerente com
 * o que sobrou, e são três coisas:
 *
 * - as aspas das citações (ver `citacoesSemOsRemovidos`);
 * - o endereço derivado. Um inciso que pendia do artigo apagado passa a pender
 *   do anterior, e o `linkName` que ele trazia ("art2i") passa a apontar para
 *   um endereço que não existe mais. Por isso o que vem depois do primeiro
 *   removido perde o `linkName` e é endereçado de novo. O que vem antes não
 *   muda de pai, e por isso não se mexe nele.
 * - o endereço que veio **dentro do conteúdo** do arquivo não se toca: é o que
 *   as remissões já publicadas citam (invariante 12).
 *
 * Devolve o mesmo documento quando nenhum dos `ids` está no ato.
 */
export function removerDispositivos(
  doc: LegislativeDocument,
  ids: ReadonlySet<string>
): LegislativeDocument {
  const primeiro = doc.blocks.findIndex((bloco) => ids.has(bloco.id));
  if (primeiro === -1) return doc;

  const restantes = citacoesSemOsRemovidos(doc.blocks, ids);
  // Antes do primeiro removido, a lista é a mesma: os índices coincidem.
  const semEnderecoDepois = restantes.map((bloco, indice) =>
    indice >= primeiro && bloco.linkName ? { ...bloco, linkName: undefined } : bloco
  );

  return ancorarDispositivos({ ...doc, blocks: semEnderecoDepois });
}

/** Onde o cursor cai depois que um dispositivo sai: no fim do anterior, ou no começo do seguinte. */
export interface DestinoDoCursor {
  id: string;
  onde: 'inicio' | 'fim';
}

/**
 * O dispositivo que recebe o cursor quando `removidos` sai de `blocos` (a lista
 * ainda inteira, antes da remoção).
 *
 * `preferencia` diz o lado: `antes` é o Backspace (cai no fim do que vinha
 * antes), `depois` é o Del (cai no começo do que vem). A busca só atravessa o
 * anexo — o corpo e o anexo se separam pelas assinaturas, e o cursor não dá um
 * salto por cima delas (regra 14 da doutrina de interface) — quando não há
 * nenhum dispositivo do mesmo lado. Por isso a ordem é: mesmo lado no sentido
 * preferido, mesmo lado no outro, e só então o outro lado.
 */
export function destinoDoCursor(
  blocos: readonly LegislativeBlock[],
  removidos: ReadonlySet<string>,
  preferencia: 'antes' | 'depois'
): DestinoDoCursor | undefined {
  const primeiro = blocos.findIndex((bloco) => removidos.has(bloco.id));
  if (primeiro === -1) return undefined;

  const corte = inicioDoAnexo(blocos);
  const regiaoDoRemovido = primeiro < corte ? 'corpo' : 'anexo';
  const regiaoDe = (indice: number) => (indice < corte ? 'corpo' : 'anexo');

  const procurar = (sentido: 'antes' | 'depois', soDaRegiao: boolean): DestinoDoCursor | undefined => {
    const indices =
      sentido === 'antes'
        ? Array.from({ length: primeiro }, (_, k) => primeiro - 1 - k)
        : Array.from({ length: blocos.length - primeiro }, (_, k) => primeiro + k);
    // Tabela não recebe o cursor: o começo do campo dela fica antes do <table>,
    // dentro do dispositivo, e digitar ali poria texto onde não cabe.
    const vivos = indices.filter(
      (indice) => !removidos.has(blocos[indice].id) && blocos[indice].type !== 'TABELA'
    );
    const escolhido = soDaRegiao
      ? vivos.find((indice) => regiaoDe(indice) === regiaoDoRemovido)
      : vivos[0];
    if (escolhido === undefined) return undefined;

    return { id: blocos[escolhido].id, onde: sentido === 'antes' ? 'fim' : 'inicio' };
  };

  const outro = preferencia === 'antes' ? 'depois' : 'antes';
  return (
    procurar(preferencia, true) ??
    procurar(outro, true) ??
    procurar(preferencia, false) ??
    procurar(outro, false)
  );
}
