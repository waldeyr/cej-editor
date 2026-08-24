import { describe, expect, it } from 'vitest';
import { prepararHtmlDeImportacao } from './docxHtml';
import { deserializePlanaltoHtmlToDocument } from './htmlSerializer';

describe('adaptador de HTML de importação', () => {
  it('mantém um link por linha na célula de abertura vinda do mammoth (um <p> por link)', () => {
    // O mammoth escreve cada linha de uma célula de tabela como o Word a
    // digitou: um `<p>` por Enter, sem `<br>` — diferente do HTML do próprio
    // Planalto, que junta os links num `<font>` só separado por `<br>`.
    const preparado = prepararHtmlDeImportacao(`
      <table><tr>
        <td>
          <p><a href="L8112compilado.htm">Texto compilado</a></p>
          <p><a href="#art1">Vigência</a></p>
        </td>
        <td><p align="justify">Dispõe sobre o regime jurídico dos servidores.</p></td>
      </tr></table>
      <p>O PRESIDENTE DA REPÚBLICA Faço saber que a lei decreta:</p>
    `);
    const doc = deserializePlanaltoHtmlToDocument(preparado.html);

    expect(doc.avisosPreliminares).toBe(
      '<a href="L8112compilado.htm">Texto compilado</a><br><a href="#art1">Vigência</a>'
    );
  });

  it('preserva blocos semânticos que outro conversor escreve fora de parágrafos', () => {
    const preparado = prepararHtmlDeImportacao(`
      <div><strong>Art. 1º</strong> Fica criado o programa.</div>
      <blockquote>II - A execução observará o regulamento.</blockquote>
      <figure><figcaption>ANEXO I</figcaption></figure>
      <table><tr><td>Código</td><td>Valor</td></tr></table>
    `);
    const doc = deserializePlanaltoHtmlToDocument(preparado.html);

    expect(doc.blocks.map((block) => `${block.numberLabel || ''} ${block.rawText}`)).toEqual(
      expect.arrayContaining([
        'Art. 1º Fica criado o programa.',
        'II - A execução observará o regulamento.',
        ' ANEXO I',
      ])
    );
    expect(doc.blocks.filter((block) => block.type === 'TABELA')).toHaveLength(1);
  });
});
