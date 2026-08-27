/// <reference types="vite/client" />

/**
 * A versão do `package.json`, trocada por literal no momento do build
 * (`define`, em `vite.config.ts`). Quem lê é `utils/versao.ts`.
 */
declare const __VERSAO_DO_PROGRAMA__: string;
