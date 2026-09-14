import { describe, expect, it } from 'vitest';
import {
  TableProperties,
  applyTableProperties,
  positionOfTableCell,
  readTableProperties,
} from './tableProperties';

const html = `
  <table class="MsoTableGrid" style="border-collapse: collapse; width: 100%; margin: 15px 0;">
    <tbody>
      <tr><th rowspan="2">Grupo</th><th>Nome</th></tr>
      <tr><td>Valor</td></tr>
    </tbody>
  </table>`;

const properties: TableProperties = {
  preferredWidth: '12.5',
  widthUnit: 'cm',
  alignment: 'center',
  indent: '1',
  wrapping: 'none',
  rowHeight: '1.2',
  rowHeightRule: 'exact',
  repeatHeader: true,
  preventRowBreak: true,
  columnWidth: '4.5',
  cellHorizontalAlign: 'right',
  cellVerticalAlign: 'middle',
  cellPadding: '0.2',
  cellBackground: '#ffeeaa',
  altTitle: 'Valores por grupo',
  altDescription: 'Tabela com grupos e valores.',
};

describe('propriedades de tabela', () => {
  it('descobre a coluna visual depois de uma célula mesclada verticalmente', () => {
    const document = new DOMParser().parseFromString(html, 'text/html');
    const table = document.querySelector('table')!;
    const value = Array.from(table.querySelectorAll('td')).find((cell) => cell.textContent === 'Valor')!;

    expect(positionOfTableCell(table, value)).toEqual({ row: 1, column: 1 });
  });

  it('grava propriedades gerais, da linha, coluna, célula e acessibilidade no HTML', () => {
    const result = applyTableProperties(html, properties, { row: 0, column: 1 });
    const document = new DOMParser().parseFromString(result, 'text/html');
    const table = document.querySelector('table')!;
    const header = table.querySelector('thead tr') as HTMLTableRowElement;
    const name = table.querySelector('thead th:nth-child(2)') as HTMLElement;

    expect(table.style.width).toBe('12.5cm');
    expect(table.style.marginLeft).toBe('auto');
    expect(table.dataset.cejTableAlignment).toBe('center');
    expect(table.getAttribute('title')).toBe('Valores por grupo');
    expect(table.dataset.cejAltDescription).toBe('Tabela com grupos e valores.');
    expect(header.style.height).toBe('1.2cm');
    expect(header.style.breakInside).toBe('avoid');
    expect(table.querySelector('colgroup col:nth-child(2)')?.getAttribute('style')).toContain('width: 4.5cm');
    expect(name.style.textAlign).toBe('right');
    expect(name.style.verticalAlign).toBe('middle');
    expect(name.style.padding).toBe('0.2cm');
    expect(name.style.backgroundColor).toBe('rgb(255, 238, 170)');
    expect(table.querySelector('th[rowspan="2"]')).toBeTruthy();
  });

  it('relê o estado aplicado para a próxima abertura da modal', () => {
    const result = applyTableProperties(html, properties, { row: 0, column: 1 });
    const restored = readTableProperties(result, { row: 0, column: 1 });

    expect(restored.preferredWidth).toBe('12.5');
    expect(restored.widthUnit).toBe('cm');
    expect(restored.alignment).toBe('center');
    expect(restored.columnWidth).toBe('4.5');
    expect(restored.altTitle).toBe('Valores por grupo');
  });

  it('preserva estilos legados de célula quando uma aba diferente é aplicada', () => {
    const legacy = '<table><tbody><tr><td style="padding: 6px; background: #ffeeaa">Valor</td></tr></tbody></table>';
    const next = readTableProperties(legacy);
    next.preferredWidth = '10';

    const result = applyTableProperties(legacy, next, { row: 0, column: 0 }, new Set(['preferredWidth']));
    const document = new DOMParser().parseFromString(result, 'text/html');
    const cell = document.querySelector('td') as HTMLElement;

    expect(document.querySelector('table')?.style.width).toBe('10cm');
    expect(cell.style.padding).toBe('6px');
    expect(cell.style.background).toBe('rgb(255, 238, 170)');
  });

  it('devolve a linha ao corpo da tabela quando o cabeçalho repetido é desmarcado', () => {
    const header = applyTableProperties(html, properties, { row: 0, column: 0 }, new Set(['repeatHeader']));
    const withoutHeader = { ...readTableProperties(header, { row: 0, column: 0 }), repeatHeader: false };
    const result = applyTableProperties(header, withoutHeader, { row: 0, column: 0 }, new Set(['repeatHeader']));
    const document = new DOMParser().parseFromString(result, 'text/html');

    expect(document.querySelector('thead')).toBeNull();
    expect(document.querySelector('tbody tr')?.textContent).toContain('Grupo');
  });
});
