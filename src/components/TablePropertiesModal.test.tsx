import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { TablePropertiesModal } from './TablePropertiesModal';

const table = '<table><tbody><tr><td>Valor</td></tr></tbody></table>';

afterEach(cleanup);

describe('TablePropertiesModal', () => {
  it('abre na aba geral e entrega as propriedades escolhidas ao aplicar', () => {
    const onApply = vi.fn();
    const onClose = vi.fn();
    const { getByLabelText, getByRole } = render(
      <TablePropertiesModal
        isOpen
        html={table}
        position={{ row: 0, column: 0 }}
        onApply={onApply}
        onClose={onClose}
      />
    );

    fireEvent.change(getByLabelText('Largura preferencial'), { target: { value: '15' } });
    fireEvent.change(getByLabelText('Alinhamento'), { target: { value: 'center' } });
    fireEvent.click(getByRole('button', { name: 'Aplicar' }));

    expect(onApply.mock.calls[0][0]).toEqual(expect.objectContaining({ preferredWidth: '15', alignment: 'center' }));
    expect(onApply.mock.calls[0][1]).toEqual(new Set(['preferredWidth', 'alignment']));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('expõe as abas de linha, coluna, célula e texto alternativo', () => {
    const { getByRole, getByLabelText } = render(
      <TablePropertiesModal
        isOpen
        html={table}
        position={{ row: 0, column: 0 }}
        onApply={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(getByRole('tab', { name: 'Linha' }));
    expect(getByLabelText('Não dividir a linha entre páginas')).toBeTruthy();
    fireEvent.click(getByRole('tab', { name: 'Coluna' }));
    expect(getByLabelText('Largura preferencial')).toBeTruthy();
    fireEvent.click(getByRole('tab', { name: 'Célula' }));
    expect(getByLabelText('Cor de preenchimento')).toBeTruthy();
    fireEvent.click(getByRole('tab', { name: 'Texto Alt' }));
    expect(getByLabelText('Descrição')).toBeTruthy();
  });
});
