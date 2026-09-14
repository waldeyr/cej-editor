/**
 * Propriedades de tabela ficam no HTML que já é a fonte de verdade dos blocos
 * TABELA. Assim não há um segundo modelo para sincronizar ao salvar, exportar
 * ou reabrir um ato importado.
 */
export type TableAlignment = 'left' | 'center' | 'right';
export type TableWrapping = 'none' | 'around';
export type TableLengthUnit = 'cm' | '%';
export type TableRowHeightRule = 'minimum' | 'exact';

export interface TableCellPosition {
  row: number;
  column: number;
}

export interface TableProperties {
  preferredWidth: string;
  widthUnit: TableLengthUnit;
  alignment: TableAlignment;
  indent: string;
  wrapping: TableWrapping;
  rowHeight: string;
  rowHeightRule: TableRowHeightRule;
  repeatHeader: boolean;
  preventRowBreak: boolean;
  columnWidth: string;
  cellHorizontalAlign: 'left' | 'center' | 'right' | 'justify';
  cellVerticalAlign: 'top' | 'middle' | 'bottom';
  cellPadding: string;
  cellBackground: string;
  altTitle: string;
  altDescription: string;
}

export type TablePropertyName = keyof TableProperties;

const EMPTY_PROPERTIES: TableProperties = {
  preferredWidth: '',
  widthUnit: 'cm',
  alignment: 'left',
  indent: '0',
  wrapping: 'none',
  rowHeight: '',
  rowHeightRule: 'minimum',
  repeatHeader: false,
  preventRowBreak: false,
  columnWidth: '',
  cellHorizontalAlign: 'left',
  cellVerticalAlign: 'top',
  cellPadding: '',
  cellBackground: '',
  altTitle: '',
  altDescription: '',
};

function numberAndUnit(value: string): { number: string; unit: TableLengthUnit } | null {
  const match = value.trim().match(/^([0-9]+(?:[.,][0-9]+)?)(cm|%)$/i);
  if (!match) return null;
  return { number: match[1].replace(',', '.'), unit: match[2] === '%' ? '%' : 'cm' };
}

function cssLength(value: string, unit: TableLengthUnit = 'cm'): string {
  const number = Number(value.replace(',', '.'));
  return Number.isFinite(number) && number >= 0 ? `${number}${unit}` : '';
}

function styleValue(style: CSSStyleDeclaration, property: string): string {
  return style.getPropertyValue(property) || '';
}

function rowsOf(table: HTMLTableElement): HTMLTableRowElement[] {
  return Array.from(table.querySelectorAll('tr'));
}

function visualColumnCount(table: HTMLTableElement): number {
  return rowsOf(table).reduce(
    (widest, row) =>
      Math.max(
        widest,
        Array.from(row.children).reduce(
          (columns, cell) => columns + Math.max(1, Number(cell.getAttribute('colspan')) || 1),
          0
        )
      ),
    1
  );
}

/** Cria um colgroup só quando uma largura por coluna é realmente escolhida. */
function ensureColgroup(table: HTMLTableElement): HTMLTableColElement[] {
  const count = visualColumnCount(table);
  let colgroup = table.querySelector(':scope > colgroup');
  if (!colgroup) {
    colgroup = table.ownerDocument.createElement('colgroup');
    table.insertBefore(colgroup, table.firstChild);
  }
  while (colgroup.children.length < count) colgroup.appendChild(table.ownerDocument.createElement('col'));
  while (colgroup.children.length > count) colgroup.lastElementChild?.remove();
  return Array.from(colgroup.querySelectorAll('col'));
}

/**
 * A posição é visual, não apenas o índice de filho. Uma célula depois de um
 * rowspan/colspan continua recebendo a coluna que o redator enxerga.
 */
export function positionOfTableCell(table: HTMLTableElement, target: Element): TableCellPosition | null {
  const occupied: number[] = [];
  const rows = rowsOf(table);

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    let column = 0;
    for (const cell of Array.from(row.children)) {
      while (occupied[column] > 0) column += 1;
      const colspan = Math.max(1, Number(cell.getAttribute('colspan')) || 1);
      const rowspan = Math.max(1, Number(cell.getAttribute('rowspan')) || 1);
      if (cell === target) return { row: rowIndex, column };
      for (let offset = 0; offset < colspan; offset += 1) {
        if (rowspan > 1) occupied[column + offset] = Math.max(occupied[column + offset] || 0, rowspan);
      }
      column += colspan;
    }
    occupied.forEach((value, index) => {
      if (value > 0) occupied[index] = value - 1;
    });
  }
  return null;
}

function cellAt(table: HTMLTableElement, position: TableCellPosition): HTMLElement | null {
  const occupied: number[] = [];
  const rows = rowsOf(table);

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    let column = 0;
    for (const cell of Array.from(row.children)) {
      while (occupied[column] > 0) column += 1;
      const colspan = Math.max(1, Number(cell.getAttribute('colspan')) || 1);
      const rowspan = Math.max(1, Number(cell.getAttribute('rowspan')) || 1);
      if (
        rowIndex === position.row &&
        position.column >= column &&
        position.column < column + colspan
      ) {
        return cell as HTMLElement;
      }
      for (let offset = 0; offset < colspan; offset += 1) {
        if (rowspan > 1) occupied[column + offset] = Math.max(occupied[column + offset] || 0, rowspan);
      }
      column += colspan;
    }
    occupied.forEach((value, index) => {
      if (value > 0) occupied[index] = value - 1;
    });
  }
  return null;
}

function tableFromHtml(html: string): HTMLTableElement | null {
  return new DOMParser().parseFromString(html, 'text/html').querySelector('table');
}

export function readTableProperties(html: string, position: TableCellPosition = { row: 0, column: 0 }): TableProperties {
  const table = tableFromHtml(html);
  if (!table) return { ...EMPTY_PROPERTIES };

  const width = numberAndUnit(styleValue(table.style, 'width') || table.getAttribute('width') || '');
  const indent = numberAndUnit(styleValue(table.style, 'margin-left'));
  const alignment = (table.dataset.cejTableAlignment as TableAlignment | undefined) ||
    (table.style.float === 'right' ? 'right' : table.style.marginLeft === 'auto' ? 'center' : 'left');
  const row = rowsOf(table)[position.row] || rowsOf(table)[0];
  const column = table.querySelector(':scope > colgroup')?.children[position.column] as HTMLTableColElement | undefined;
  const cell = cellAt(table, position) || cellAt(table, { row: 0, column: 0 });
  const rowHeight = row && numberAndUnit(styleValue(row.style, 'height'));
  const padding = cell && numberAndUnit(styleValue(cell.style, 'padding'));

  return {
    ...EMPTY_PROPERTIES,
    preferredWidth: width?.number || '',
    widthUnit: width?.unit || 'cm',
    alignment: alignment === 'center' || alignment === 'right' ? alignment : 'left',
    indent: indent?.number || '0',
    wrapping: table.dataset.cejTableWrapping === 'around' || Boolean(table.style.float) ? 'around' : 'none',
    rowHeight: rowHeight?.number || '',
    rowHeightRule: row?.dataset.cejHeightRule === 'exact' ? 'exact' : 'minimum',
    repeatHeader: row?.dataset.cejRepeatHeader === 'true' || row?.parentElement?.tagName === 'THEAD',
    preventRowBreak: row?.style.breakInside === 'avoid',
    columnWidth: column ? numberAndUnit(styleValue(column.style, 'width'))?.number || '' : '',
    cellHorizontalAlign: (cell?.style.textAlign as TableProperties['cellHorizontalAlign']) || 'left',
    cellVerticalAlign: (cell?.style.verticalAlign as TableProperties['cellVerticalAlign']) || 'top',
    cellPadding: padding?.number || '',
    cellBackground: cell?.style.backgroundColor || '',
    altTitle: table.getAttribute('title') || '',
    altDescription: table.dataset.cejAltDescription || '',
  };
}

function moveRowToHeader(table: HTMLTableElement, row: HTMLTableRowElement, repeat: boolean): void {
  if (repeat) {
    let thead = table.querySelector(':scope > thead');
    if (!thead) {
      thead = table.ownerDocument.createElement('thead');
      const before = table.querySelector(':scope > tbody') || null;
      table.insertBefore(thead, before);
    }
    thead.appendChild(row);
    return;
  }

  const parent = row.parentElement;
  if (parent?.tagName !== 'THEAD') return;
  let tbody = table.querySelector(':scope > tbody');
  if (!tbody) {
    tbody = table.ownerDocument.createElement('tbody');
    table.appendChild(tbody);
  }
  tbody.insertBefore(row, tbody.firstChild);
  if (!parent.children.length) parent.remove();
}

/** Aplica um único estado atômico e devolve o HTML que será gravado no bloco. */
export function applyTableProperties(
  html: string,
  properties: TableProperties,
  position: TableCellPosition = { row: 0, column: 0 },
  changedFields?: ReadonlySet<TablePropertyName>
): string {
  const table = tableFromHtml(html);
  if (!table) return html;

  const changed = (...names: TablePropertyName[]) =>
    !changedFields || names.some((name) => changedFields.has(name));

  if (changed('preferredWidth', 'widthUnit')) {
    const preferredWidth = cssLength(properties.preferredWidth, properties.widthUnit);
    if (preferredWidth) table.style.width = preferredWidth;
    else table.style.removeProperty('width');
  }

  if (changed('alignment', 'indent', 'wrapping')) {
    const indent = cssLength(properties.indent);
    table.dataset.cejTableAlignment = properties.alignment;
    table.dataset.cejTableWrapping = properties.wrapping;
    if (properties.wrapping === 'around') {
      table.style.float = properties.alignment === 'right' ? 'right' : 'left';
      table.style.marginLeft = indent || '0cm';
      table.style.marginRight = '0cm';
    } else {
      table.style.removeProperty('float');
      if (properties.alignment === 'center') {
        table.style.marginLeft = 'auto';
        table.style.marginRight = 'auto';
      } else if (properties.alignment === 'right') {
        table.style.marginLeft = 'auto';
        table.style.marginRight = '0cm';
      } else {
        table.style.marginLeft = indent || '0cm';
        table.style.marginRight = 'auto';
      }
    }
  }

  const rows = rowsOf(table);
  const row = rows[position.row] || rows[0];
  if (row) {
    if (changed('rowHeight', 'rowHeightRule')) {
      const height = cssLength(properties.rowHeight);
      if (height) row.style.height = height;
      else row.style.removeProperty('height');
      row.dataset.cejHeightRule = properties.rowHeightRule;
      row.style.minHeight = properties.rowHeightRule === 'minimum' && height ? height : '';
      if (properties.rowHeightRule === 'minimum') row.style.removeProperty('height');
    }
    if (changed('preventRowBreak')) row.style.breakInside = properties.preventRowBreak ? 'avoid' : '';
    if (changed('repeatHeader')) {
      row.dataset.cejRepeatHeader = String(properties.repeatHeader);
      moveRowToHeader(table, row, properties.repeatHeader);
    }
  }

  if (changed('columnWidth')) {
    const columnWidth = cssLength(properties.columnWidth);
    const columns = ensureColgroup(table);
    const column = columns[position.column];
    if (column) {
      if (columnWidth) column.style.width = columnWidth;
      else column.style.removeProperty('width');
    }
  }

  const cell = cellAt(table, position) || cellAt(table, { row: 0, column: 0 });
  if (cell) {
    if (changed('cellHorizontalAlign')) cell.style.textAlign = properties.cellHorizontalAlign;
    if (changed('cellVerticalAlign')) cell.style.verticalAlign = properties.cellVerticalAlign;
    if (changed('cellPadding')) {
      const padding = cssLength(properties.cellPadding);
      if (padding) cell.style.padding = padding;
      else cell.style.removeProperty('padding');
    }
    if (changed('cellBackground')) {
      if (properties.cellBackground.trim()) cell.style.backgroundColor = properties.cellBackground.trim();
      else cell.style.removeProperty('background-color');
    }
  }

  if (changed('altTitle')) {
    if (properties.altTitle.trim()) table.setAttribute('title', properties.altTitle.trim());
    else table.removeAttribute('title');
  }
  if (changed('altDescription')) {
    if (properties.altDescription.trim()) table.dataset.cejAltDescription = properties.altDescription.trim();
    else delete table.dataset.cejAltDescription;
  }

  return table.outerHTML;
}
