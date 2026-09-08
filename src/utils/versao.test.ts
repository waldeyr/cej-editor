import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { VERSAO_DO_PROGRAMA, rotuloDaVersao } from './versao';

describe('a versão do programa', () => {
  it('é a mesma do package.json, que nomeia o instalador e a tag da publicação', () => {
    const { version } = JSON.parse(
      readFileSync(resolve(__dirname, '../../package.json'), 'utf-8'),
    ) as { version: string };

    expect(VERSAO_DO_PROGRAMA).toBe(version);
  });

  it('se escreve na tela com o "v" da tag', () => {
    expect(rotuloDaVersao('0.3.5')).toBe('v0.3.5');
  });

  it('não escreve nada quando não se sabe a versão, em vez de mostrar um "v" solto', () => {
    expect(rotuloDaVersao('')).toBe('');
  });
});
