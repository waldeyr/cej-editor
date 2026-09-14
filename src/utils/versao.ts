/**
 * A versão do programa, como o instalador e a tag da publicação a escrevem.
 *
 * Vem do `package.json` por substituição no build (`vite.config.ts`), e não de
 * uma constante mantida à mão: é o mesmo número que nomeia
 * `CEJ-EDITOR-0.3.6.dmg` e que a tag `v0.3.6` carrega, de modo que o redator
 * que abre um chamado diz o número do programa que está de fato usando.
 *
 * O valor de reserva cobre quem importe este módulo fora do build do Vite — um
 * teste avulso, uma ferramenta —, onde a substituição não acontece: sem ele a
 * leitura estoura com `ReferenceError` e derruba a barra de estado inteira por
 * causa de um dado acessório.
 */
export const VERSAO_DO_PROGRAMA: string =
  typeof __VERSAO_DO_PROGRAMA__ === 'string' ? __VERSAO_DO_PROGRAMA__ : '';

/** Como a versão se escreve na tela: "v0.3.6". Vazia quando não se sabe qual é. */
export const rotuloDaVersao = (versao: string = VERSAO_DO_PROGRAMA): string =>
  versao ? `v${versao}` : '';
