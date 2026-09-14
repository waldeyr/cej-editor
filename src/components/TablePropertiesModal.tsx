import React, { useEffect, useState } from 'react';
import { Check, Table, X } from 'lucide-react';
import {
  TableCellPosition,
  TablePropertyName,
  TableProperties,
  TableRowHeightRule,
  readTableProperties,
} from '../utils/tableProperties';
import {
  BTN_FANTASMA,
  BTN_FANTASMA_TEXTO,
  BTN_PRIMARIO,
  CAMPO,
  MODAL_CABECALHO,
  MODAL_CAIXA,
  MODAL_RODAPE,
  MODAL_VEU,
} from '../utils/estilos';

type Tab = 'table' | 'row' | 'column' | 'cell' | 'alt';

const tabs: { id: Tab; label: string }[] = [
  { id: 'table', label: 'Tabela' },
  { id: 'row', label: 'Linha' },
  { id: 'column', label: 'Coluna' },
  { id: 'cell', label: 'Célula' },
  { id: 'alt', label: 'Texto Alt' },
];

interface TablePropertiesModalProps {
  isOpen: boolean;
  html: string;
  position: TableCellPosition;
  onApply: (properties: TableProperties, changedFields: ReadonlySet<TablePropertyName>) => void;
  onClose: () => void;
}

const fieldLabel = 'block text-lista text-texto-fraco mb-1';

/**
 * Janela inspirada nas propriedades de tabela dos editores de documento, mas
 * com controles que tenham tradução direta e estável para HTML e CSS.
 */
export const TablePropertiesModal: React.FC<TablePropertiesModalProps> = ({
  isOpen,
  html,
  position,
  onApply,
  onClose,
}) => {
  const [tab, setTab] = useState<Tab>('table');
  const [properties, setProperties] = useState<TableProperties>(() => readTableProperties(html, position));
  const [changedFields, setChangedFields] = useState<Set<TablePropertyName>>(new Set());

  useEffect(() => {
    if (isOpen) {
      setTab('table');
      setProperties(readTableProperties(html, position));
      setChangedFields(new Set());
    }
  }, [html, isOpen, position.column, position.row]);

  if (!isOpen) return null;

  const update = <K extends TablePropertyName>(key: K, value: TableProperties[K]) => {
    setProperties((current) => ({ ...current, [key]: value }));
    setChangedFields((current) => new Set(current).add(key));
  };

  const numberInput = (
    id: string,
    value: string,
    onChange: (value: string) => void,
    suffix = 'cm',
    autoFocus = false
  ) => (
    <div className="flex items-center gap-2">
      <input
        id={id}
        type="number"
        min={0}
        step="0.1"
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={CAMPO}
        autoFocus={autoFocus}
      />
      <span className="w-7 text-lista text-texto-fraco">{suffix}</span>
    </div>
  );

  const content = () => {
    if (tab === 'table') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
          <div>
            <label htmlFor="cej-table-width" className={fieldLabel}>Largura preferencial</label>
            <div className="flex gap-2">
              <input
                id="cej-table-width"
                type="number"
                min={0}
                step="0.1"
                inputMode="decimal"
                value={properties.preferredWidth}
                onChange={(event) => update('preferredWidth', event.target.value)}
                className={CAMPO}
                autoFocus
              />
              <select
                aria-label="Unidade da largura"
                value={properties.widthUnit}
                onChange={(event) => update('widthUnit', event.target.value as TableProperties['widthUnit'])}
                className={`${CAMPO} w-24`}
              >
                <option value="cm">cm</option>
                <option value="%">%</option>
              </select>
            </div>
            <p className="mt-1 text-[11px] text-texto-fraco">Vazio mantém a largura natural da tabela.</p>
          </div>

          <div>
            <label htmlFor="cej-table-alignment" className={fieldLabel}>Alinhamento</label>
            <select
              id="cej-table-alignment"
              value={properties.alignment}
              onChange={(event) => update('alignment', event.target.value as TableProperties['alignment'])}
              className={CAMPO}
            >
              <option value="left">À esquerda</option>
              <option value="center">Centralizado</option>
              <option value="right">À direita</option>
            </select>
          </div>

          <div>
            <label htmlFor="cej-table-indent" className={fieldLabel}>Recuar a partir da esquerda</label>
            {numberInput('cej-table-indent', properties.indent, (value) => update('indent', value))}
          </div>

          <div>
            <label htmlFor="cej-table-wrapping" className={fieldLabel}>Disposição do texto</label>
            <select
              id="cej-table-wrapping"
              value={properties.wrapping}
              onChange={(event) => update('wrapping', event.target.value as TableProperties['wrapping'])}
              className={CAMPO}
            >
              <option value="none">Nenhuma</option>
              <option value="around">Ao redor</option>
            </select>
            <p className="mt-1 text-[11px] text-texto-fraco">“Ao redor” permite que o texto acompanhe a tabela.</p>
          </div>
        </div>
      );
    }

    if (tab === 'row') {
      return (
        <div className="space-y-4">
          <p className="text-lista text-texto-fraco">As opções serão aplicadas à linha {position.row + 1}.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cej-table-row-height" className={fieldLabel}>Altura</label>
              {numberInput('cej-table-row-height', properties.rowHeight, (value) => update('rowHeight', value), 'cm', true)}
            </div>
            <div>
              <label htmlFor="cej-table-row-rule" className={fieldLabel}>Regra de altura</label>
              <select
                id="cej-table-row-rule"
                value={properties.rowHeightRule}
                onChange={(event) => update('rowHeightRule', event.target.value as TableRowHeightRule)}
                className={CAMPO}
              >
                <option value="minimum">No mínimo</option>
                <option value="exact">Exata</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-lista text-texto">
            <input
              type="checkbox"
              checked={properties.repeatHeader}
              onChange={(event) => update('repeatHeader', event.target.checked)}
            />
            Repetir como cabeçalho no topo de cada página
          </label>
          <label className="flex items-center gap-2 text-lista text-texto">
            <input
              type="checkbox"
              checked={properties.preventRowBreak}
              onChange={(event) => update('preventRowBreak', event.target.checked)}
            />
            Não dividir a linha entre páginas
          </label>
        </div>
      );
    }

    if (tab === 'column') {
      return (
        <div className="space-y-4">
          <p className="text-lista text-texto-fraco">A largura será aplicada à coluna {position.column + 1}.</p>
          <div className="max-w-xs">
            <label htmlFor="cej-table-column-width" className={fieldLabel}>Largura preferencial</label>
            {numberInput('cej-table-column-width', properties.columnWidth, (value) => update('columnWidth', value), 'cm', true)}
          </div>
          <p className="text-lista text-texto-fraco">A grade da tabela mantém a largura mesmo quando houver células mescladas.</p>
        </div>
      );
    }

    if (tab === 'cell') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cej-table-cell-horizontal" className={fieldLabel}>Alinhamento horizontal</label>
            <select
              id="cej-table-cell-horizontal"
              value={properties.cellHorizontalAlign}
              onChange={(event) => update('cellHorizontalAlign', event.target.value as TableProperties['cellHorizontalAlign'])}
              className={CAMPO}
              autoFocus
            >
              <option value="left">À esquerda</option>
              <option value="center">Centralizado</option>
              <option value="right">À direita</option>
              <option value="justify">Justificado</option>
            </select>
          </div>
          <div>
            <label htmlFor="cej-table-cell-vertical" className={fieldLabel}>Alinhamento vertical</label>
            <select
              id="cej-table-cell-vertical"
              value={properties.cellVerticalAlign}
              onChange={(event) => update('cellVerticalAlign', event.target.value as TableProperties['cellVerticalAlign'])}
              className={CAMPO}
            >
              <option value="top">Superior</option>
              <option value="middle">Centralizado</option>
              <option value="bottom">Inferior</option>
            </select>
          </div>
          <div>
            <label htmlFor="cej-table-cell-padding" className={fieldLabel}>Margem interna</label>
            {numberInput('cej-table-cell-padding', properties.cellPadding, (value) => update('cellPadding', value))}
          </div>
          <div>
            <label htmlFor="cej-table-cell-background" className={fieldLabel}>Cor de preenchimento</label>
            <input
              id="cej-table-cell-background"
              type="text"
              placeholder="#ffffff ou transparent"
              value={properties.cellBackground}
              onChange={(event) => update('cellBackground', event.target.value)}
              className={CAMPO}
            />
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <p className="text-lista text-texto-fraco">Essas informações acompanham a tabela no HTML exportado.</p>
        <div>
          <label htmlFor="cej-table-alt-title" className={fieldLabel}>Título</label>
          <input
            id="cej-table-alt-title"
            type="text"
            value={properties.altTitle}
            onChange={(event) => update('altTitle', event.target.value)}
            className={CAMPO}
            autoFocus
          />
        </div>
        <div>
          <label htmlFor="cej-table-alt-description" className={fieldLabel}>Descrição</label>
          <textarea
            id="cej-table-alt-description"
            value={properties.altDescription}
            onChange={(event) => update('altDescription', event.target.value)}
            className={`${CAMPO} h-24 py-2 resize-y`}
          />
        </div>
      </div>
    );
  };

  return (
    <div className={MODAL_VEU} role="presentation" onMouseDown={(event) => event.currentTarget === event.target && onClose()}>
      <div className={`${MODAL_CAIXA} max-w-2xl`} role="dialog" aria-modal="true" aria-labelledby="cej-table-properties-title">
        <div className={MODAL_CABECALHO}>
          <div className="flex items-center gap-2 text-titulo text-texto-forte">
            <Table size={18} className="text-acao shrink-0" />
            <span id="cej-table-properties-title">Propriedades da tabela</span>
          </div>
          <button type="button" onClick={onClose} className={BTN_FANTASMA} title="Fechar">
            <X size={16} />
          </button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onApply(properties, changedFields);
            onClose();
          }}
        >
          <div className="px-5 pt-3 border-b border-borda-suave flex gap-1 overflow-x-auto" role="tablist" aria-label="Seções das propriedades da tabela">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`px-2.5 py-2 text-comando border-b-2 whitespace-nowrap transition-colors ${
                  tab === item.id ? 'border-acao text-acao-forte' : 'border-transparent text-texto-fraco hover:text-texto'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="px-5 py-5 min-h-[250px]">{content()}</div>

          <div className={MODAL_RODAPE}>
            <button type="button" onClick={onClose} className={BTN_FANTASMA_TEXTO}>Cancelar</button>
            <button type="submit" className={BTN_PRIMARIO}>
              <Check size={13} aria-hidden="true" /> Aplicar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
