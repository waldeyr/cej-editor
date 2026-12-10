/**
 * Folha de estilo e script de leitura do Portal da Legislação da Presidência da República,
 * reproduzindo o padrão oficial publicado em portaldalegislacao.presidencia.gov.br
 * (referência: Decreto nº 12.002, de 22 de abril de 2024).
 */

export const PORTAL_BRASAO_URL = 'https://portaldalegislacao.presidencia.gov.br/_assets/brasao.svg';

export const PORTAL_CSS = `
@font-face{font-family:'Rawline';font-style:normal;font-weight:400;font-display:swap;src:url("https://portaldalegislacao.presidencia.gov.br/_assets/fonts/rawline-400.woff2") format("woff2")}
@font-face{font-family:'Rawline';font-style:italic;font-weight:400;font-display:swap;src:url("https://portaldalegislacao.presidencia.gov.br/_assets/fonts/rawline-400i.woff2") format("woff2")}
@font-face{font-family:'Rawline';font-style:normal;font-weight:500;font-display:swap;src:url("https://portaldalegislacao.presidencia.gov.br/_assets/fonts/rawline-500.woff2") format("woff2")}
@font-face{font-family:'Rawline';font-style:normal;font-weight:600;font-display:swap;src:url("https://portaldalegislacao.presidencia.gov.br/_assets/fonts/rawline-600.woff2") format("woff2")}
@font-face{font-family:'Rawline';font-style:normal;font-weight:700;font-display:swap;src:url("https://portaldalegislacao.presidencia.gov.br/_assets/fonts/rawline-700.woff2") format("woff2")}
:root{color-scheme:light;--escala:1;--bl-navy:#181d26;--bl-blue:#1b61c9;--bl-blue-mid:#254fad;--bl-blue-tint:#d4e5ff;--bl-white:#ffffff;--bl-surface:#f8fafc;--bl-border:#e0e2e6;--bl-border-strong:#c5c8d0;--bl-text-weak:rgba(4,14,32,0.69);--bl-text-secondary:#333333;--bl-danger:#c5221f;--bl-danger-bg:#fdf1f1;--bl-danger-border:#ea4335;--bl-info-bg:#edf5ff;--bl-info-bg-sutil:#f6faff;--bl-shadow-card:rgba(0,0,0,0.32) 0 0 1px,rgba(0,0,0,0.08) 0 0 2px,rgba(45,127,249,0.28) 0 1px 3px,rgba(0,0,0,0.06) 0 0 0 0.5px inset;--bl-shadow-soft:rgba(15,48,106,0.05) 0 0 20px;--bl-shadow-header:0 1px 0 var(--bl-border),var(--bl-shadow-soft);--bl-focus-ring:0 0 0 3px rgba(27,97,201,0.18);--bl-radius-sm:4px;--bl-radius-md:8px;--bl-radius-btn:12px;--bl-radius-card:16px;--bl-font:'Rawline',-apple-system,system-ui,'Segoe UI',Roboto,sans-serif;--bl-size-body:1.125rem;--bl-size-md:1rem;--bl-size-caption:0.875rem;--bl-size-mini:0.75rem;--bl-lh-body:1.35;--bl-ls-body:0.18px;--bl-space-1x:8px;--bl-space-2x:16px;--bl-space-3x:24px;--bl-space-4x:32px;--bl-h-input:2.5rem;--terra:#800000;--gap:clamp(16px,0.6rem + 1.6vw,32px);--largura-texto:90ch;--largura-pagina:84rem;--recuo-cartao:clamp(20px,1rem + 2vw,40px);--sumario-trilho:2.75rem;--sumario-aberto:17rem;--fa-chevron-right:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 320 512'%3E%3Cpath d='M285.476 272.971L91.132 467.314c-9.373 9.373-24.569 9.373-33.941 0l-22.667-22.667c-9.357-9.357-9.375-24.522-.04-33.901L188.505 256 34.484 101.255c-9.335-9.379-9.317-24.544.04-33.901l22.667-22.667c9.373-9.373 24.569-9.373 33.941 0L285.475 239.03c9.373 9.372 9.373 24.568.001 33.941z'/%3E%3C/svg%3E");--fa-external:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Cpath d='M432 320h-32a16 16 0 0 0-16 16v112H64V128h144a16 16 0 0 0 16-16V80a16 16 0 0 0-16-16H48a48 48 0 0 0-48 48v352a48 48 0 0 0 48 48h352a48 48 0 0 0 48-48V336a16 16 0 0 0-16-16zM488 0H360c-21.4 0-32.1 25.9-17 41l35.7 35.7L135 320.4a24 24 0 0 0 0 34L157.7 377a24 24 0 0 0 34 0L435.3 133.3 471 169c15 15 41 4.5 41-17V24a24 24 0 0 0-24-24z'/%3E%3C/svg%3E");--fa-print:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Cpath d='M448 192V77.25c0-8.49-3.37-16.62-9.37-22.63L393.37 9.37c-6-6-14.14-9.37-22.63-9.37H96C78.33 0 64 14.33 64 32v160c-35.35 0-64 28.65-64 64v112c0 8.84 7.16 16 16 16h48v96c0 17.67 14.33 32 32 32h320c17.67 0 32-14.33 32-32v-96h48c8.84 0 16-7.16 16-16V256c0-35.35-28.65-64-64-64zm-64 256H128v-96h256v96zm0-224H128V64h192v48c0 8.84 7.16 16 16 16h48v96zm48 72c-13.25 0-24-10.74-24-24 0-13.25 10.75-24 24-24s24 10.75 24 24c0 13.26-10.75 24-24 24z'/%3E%3C/svg%3E");--fa-home:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 576 512'%3E%3Cpath d='M280.37 148.26L96 300.11V464a16 16 0 0 0 16 16l112.06-.29a16 16 0 0 0 15.92-16V368a16 16 0 0 1 16-16h64a16 16 0 0 1 16 16v95.64a16 16 0 0 0 16 16.05L464 480a16 16 0 0 0 16-16V300L295.67 148.26a12.19 12.19 0 0 0-15.3 0zM571.6 251.47L488 182.56V44.05a12 12 0 0 0-12-12h-56a12 12 0 0 0-12 12v72.61L318.47 43a48 48 0 0 0-61 0L4.34 251.47a12 12 0 0 0-1.6 16.9l25.5 31A12 12 0 0 0 45.15 301l235.22-193.74a12.19 12.19 0 0 1 15.3 0L530.9 301a12 12 0 0 0 16.9-1.6l25.5-31a12 12 0 0 0-1.7-16.93z'/%3E%3C/svg%3E");--icone-lista:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect x='3' y='5' width='18' height='2.4' rx='1.2'/%3E%3Crect x='3' y='10.8' width='18' height='2.4' rx='1.2'/%3E%3Crect x='3' y='16.6' width='18' height='2.4' rx='1.2'/%3E%3C/svg%3E")}
*,*::before,*::after{box-sizing:border-box}
html{font-size:calc(100% * var(--escala));-webkit-text-size-adjust:100%;scroll-padding-top:var(--bl-space-3x)}
html.rolagem-suave{scroll-behavior:smooth}
@media (prefers-reduced-motion:reduce){html,html.rolagem-suave{scroll-behavior:auto}*,*::before,*::after{animation-duration:0.01ms !important;animation-iteration-count:1 !important;transition-duration:0.01ms !important}}
pre,code,kbd,samp,input,button,select,textarea{font-family:var(--bl-font)}
body{margin:0;background:var(--bl-surface);color:var(--bl-navy);font-family:var(--bl-font);font-size:var(--bl-size-md);line-height:var(--bl-lh-body);letter-spacing:var(--bl-ls-body);-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
.apenas-leitor{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
:focus-visible{outline:2px solid var(--bl-blue);outline-offset:2px;border-radius:var(--bl-radius-sm)}
.pular-para{position:absolute;left:var(--bl-space-1x);top:-100%;z-index:100;padding:10px 20px;background:var(--bl-white);color:var(--bl-blue);border:1px solid var(--bl-blue);border-radius:var(--bl-radius-btn);box-shadow:var(--bl-shadow-card);font-size:var(--bl-size-md);font-weight:500;text-decoration:none}
.pular-para:focus{top:var(--bl-space-1x)}
.cabecalho{background:var(--bl-white);border-bottom:1px solid var(--bl-border);box-shadow:var(--bl-shadow-header)}
.cabecalho__interno{display:flex;align-items:center;gap:clamp(12px,2vw,20px);flex-wrap:wrap;max-width:var(--largura-pagina);margin-inline:auto;padding:12px var(--gap)}
.brasao-link{flex:none;display:block;line-height:0;border-radius:var(--bl-radius-sm)}
.brasao{display:block;width:clamp(40px,1.6rem + 2.6vw,56px);height:auto;aspect-ratio:1}
.orgao{min-width:11rem;flex:1 1 auto;text-align:center}
.orgao p{margin:0}
.orgao__topo{color:var(--bl-navy);font-size:var(--bl-size-md);font-weight:600;letter-spacing:0.4px;line-height:1.25}
.orgao__linha{color:var(--bl-text-weak);font-size:var(--bl-size-caption);font-weight:400;letter-spacing:0.14px;line-height:1.3}
.ferramentas{display:flex;gap:6px;margin-inline-start:auto}
.ferramentas button{display:inline-flex;align-items:center;justify-content:center;min-width:40px;height:var(--bl-h-input);padding:0 12px;border:1px solid var(--bl-border);border-radius:var(--bl-radius-btn);background:var(--bl-white);color:var(--bl-navy);font-family:var(--bl-font);font-size:var(--bl-size-md);font-weight:500;cursor:pointer;transition:background-color 0.15s ease,border-color 0.15s ease,color 0.15s ease}
.ferramentas button:hover:not(:disabled){background:var(--bl-surface);border-color:var(--bl-blue);color:var(--bl-blue)}
.ferramentas button:disabled{opacity:0.45;cursor:default}
.ferramentas button:focus-visible{outline:none;box-shadow:var(--bl-focus-ring)}
.ferramentas button[hidden]{display:none}
.ferramentas .imprimir{gap:8px}
.ferramentas .imprimir::before{content:"";flex:none;width:16px;height:16px;background:currentColor;-webkit-mask:var(--fa-print) center / contain no-repeat;mask:var(--fa-print) center / contain no-repeat}
.trilha-linha{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 16px;max-width:var(--largura-pagina);margin:0 auto;padding:14px var(--gap) 0}
.trilha{flex:1 1 auto;min-width:0;margin:0;font-size:12px;letter-spacing:0.06px}
.trilha__itens{display:flex;flex-wrap:wrap;align-items:center;gap:2px 0}
.trilha__itens>*{display:inline-flex;align-items:center;color:var(--bl-text-weak)}
.trilha__itens>* + *::before{content:"";flex:none;width:8px;height:8px;margin:0 7px;background:#b0b5c0;-webkit-mask:var(--fa-chevron-right) center / contain no-repeat;mask:var(--fa-chevron-right) center / contain no-repeat}
.trilha__itens>.atual{color:var(--bl-navy);font-weight:500}
.trilha__inicio{justify-content:center;width:24px;height:24px;margin:-5px 0;margin-inline-start:-5px;border-radius:var(--bl-radius-sm);color:var(--bl-text-weak)}
.trilha__inicio::after{content:"";width:14px;height:14px;background:currentColor;-webkit-mask:var(--fa-home) center / contain no-repeat;mask:var(--fa-home) center / contain no-repeat}
.trilha__inicio:hover{color:var(--bl-blue)}
.pagina,.pagina *{ -webkit-hyphens:none;-ms-hyphens:none;hyphens:none}
.pagina{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--gap);max-width:var(--largura-pagina);margin-inline:auto;padding:var(--gap)}
@media (min-width:64em){.pagina--com-sumario{grid-template-columns:auto minmax(0,1fr)}}
main{min-width:0;width:100%;max-width:calc(var(--largura-texto) + 2 * var(--recuo-cartao));margin-inline:auto;padding:var(--recuo-cartao);background:var(--bl-white);border:1px solid var(--bl-border);border-radius:var(--bl-radius-card);box-shadow:var(--bl-shadow-card)}
main>*{max-width:var(--largura-texto)}
main.largo,main.largo>*{max-width:none}
.sumario{font-size:var(--bl-size-caption);min-width:0}
@media (min-width:64em){.sumario{position:sticky;top:var(--gap);max-height:calc(100vh - var(--gap) * 2);overflow-y:auto;overscroll-behavior:contain}.sumario details{width:var(--sumario-trilho);transition:width 0.18s ease}.sumario details[open]{width:var(--sumario-aberto)}.sumario details:not([open]) summary{justify-content:center;padding-inline:0}.sumario details:not([open]) .sumario__rotulo{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}
.sumario details{background:var(--bl-white);border:1px solid var(--bl-border);border-radius:var(--bl-radius-card);box-shadow:var(--bl-shadow-card)}
.sumario summary{display:flex;align-items:center;gap:10px;min-height:var(--bl-h-input);padding:12px 16px;color:var(--bl-navy);font-size:var(--bl-size-md);font-weight:500;cursor:pointer;border-radius:var(--bl-radius-card)}
.sumario summary::-webkit-details-marker{display:none}
.sumario summary::marker{content:""}
.sumario summary::before{content:"";flex:none;width:18px;height:18px;background:currentColor;-webkit-mask:var(--icone-lista) center / contain no-repeat;mask:var(--icone-lista) center / contain no-repeat}
.sumario summary:hover{color:var(--bl-blue)}
.sumario ol{margin:0;padding:0 8px 12px;list-style:none}
.sumario a{display:block;padding:5px 8px;border-radius:var(--bl-radius-sm);color:var(--bl-text-weak);text-decoration:none;overflow-wrap:anywhere}
.sumario a:hover{background:rgba(27,97,201,0.07);color:var(--bl-blue)}
.sumario a[aria-current="true"]{background:var(--bl-info-bg);color:var(--bl-blue);font-weight:500}
.epigrafe{margin:0 0 var(--bl-space-3x);font-size:clamp(1.125rem,0.95rem + 0.7vw,1.4rem);font-weight:600;line-height:1.3;letter-spacing:-0.2px;text-align:center;text-wrap:balance;color:var(--bl-navy)}
.epigrafe a{color:var(--bl-blue);text-decoration:underline;text-underline-offset:2px;text-decoration-thickness:1px}
.epigrafe a:hover{color:var(--bl-blue-mid)}
.ementa{margin:0 0 var(--bl-space-3x);margin-inline-start:min(50%,max(0px,100% - 30ch));color:var(--terra);font-size:var(--bl-size-caption);line-height:1.5}
.ementa p{margin:0;text-align:justify;text-indent:0}
.notas{margin:0 0 var(--bl-space-3x);padding:12px 16px;background:var(--bl-white);border:0;border-radius:0;font-size:var(--bl-size-caption);line-height:1.45}
.notas p{margin:0 0 4px;text-indent:0;text-align:left}
.notas p:last-child{margin-bottom:0}
.texto{overflow-wrap:break-word}
.texto p{margin:0 0 var(--bl-space-2x);line-height:1.6;text-align:justify;text-indent:2em;hyphens:none}
.texto p.sem-recuo,.texto p.centralizado{text-indent:0}
.texto p.centralizado{text-align:center}
.texto .rotulo{display:inline-block;white-space:nowrap;text-indent:0;text-decoration-thickness:1px}
.texto :is(del,s,.revogado) .rotulo{text-decoration-line:line-through}
.texto :is(a:where([href]),u,ins) .rotulo{text-decoration-line:underline}
.texto :is(del,s,.revogado) :is(a:where([href]),u,ins) .rotulo,.texto :is(a:where([href]),u,ins) :is(del,s,.revogado) .rotulo{text-decoration-line:underline line-through}
.texto p.assinatura{margin:0;line-height:1.3;text-align:left;text-indent:0;color:var(--bl-text-weak);font-style:italic}
.texto p.assinatura.chefe{color:var(--bl-navy);font-style:normal;margin-top:var(--bl-space-2x)}
.texto p.data-assinatura:not(.centralizado){text-indent:2em;text-align:justify}
.texto .alteracao{margin:0 0 var(--bl-space-2x);padding-inline-start:var(--bl-space-3x);border-inline-start:2px solid var(--bl-border)}
.texto .alteracao .alteracao{padding-inline-start:0;border-inline-start:0}
.texto h2,.texto h3,.texto h4{margin:var(--bl-space-4x) 0 var(--bl-space-2x);color:var(--bl-navy);line-height:1.2;letter-spacing:0.05px;text-wrap:balance}
.texto h2{font-size:20px;font-weight:600;text-align:center}
.texto h3{font-size:18px;font-weight:600;text-align:center}
.texto h4{font-size:var(--bl-size-md);font-weight:500;text-align:center}
.texto h2.divisao__nome,.texto h3.divisao__nome,.texto h4.divisao__nome{margin-top:calc(-1 * var(--bl-space-1x));font-weight:500}
.texto :target{background:var(--bl-info-bg);border-radius:var(--bl-radius-sm);box-shadow:0 0 0 6px var(--bl-info-bg)}
.texto ul,.texto ol{margin:0 0 var(--bl-space-2x);padding-inline-start:2.5em}
.texto li{margin-bottom:6px;line-height:1.6;text-align:justify}
.texto blockquote{margin:var(--bl-space-2x) 0;padding-inline-start:var(--bl-space-2x);border-inline-start:2px solid var(--bl-border);color:var(--bl-text-weak)}
.texto sup,.texto sub{line-height:0}
.texto img{max-width:100%;height:auto}
.texto span,.texto font{font-family:inherit !important;font-size:inherit !important}
del,s,.revogado{text-decoration:line-through;text-decoration-thickness:1px;color:var(--bl-text-weak)}
.nota{color:var(--bl-text-weak)}
a:where([href]){color:var(--bl-blue);text-decoration:underline;text-underline-offset:2px;text-decoration-thickness:1px;transition:color 0.15s ease}
a:where([href]):hover{color:var(--bl-blue-mid)}
.texto a[href],.texto a[href] *{color:var(--bl-blue) !important}
.rolagem{overflow-x:auto;margin:0 0 var(--bl-space-3x);border:1px solid var(--bl-border-strong);border-radius:var(--bl-radius-md);background:var(--bl-white);-webkit-overflow-scrolling:touch}
.rolagem:focus-visible{outline:2px solid var(--bl-blue);outline-offset:2px}
table{width:100%;border-collapse:collapse;font-size:var(--bl-size-caption)}
caption{padding:12px 14px;color:var(--bl-text-weak);font-size:12px;font-weight:500;text-align:left;letter-spacing:0.1px}
th,td{padding:9px 14px;border-bottom:1px solid var(--bl-border);border-inline-end:1px solid var(--bl-border);text-align:left;vertical-align:top;line-height:1.4}
th:last-child,td:last-child{border-inline-end:none}
thead th{position:sticky;top:0;background:var(--bl-surface);color:var(--bl-navy);font-size:12px;font-weight:500;letter-spacing:0.1px;text-transform:uppercase}
.quadro tbody td:not(:first-child){text-align:justify}
.quadro td p,.quadro th p{text-indent:0;text-align:inherit;margin:0}
tbody tr:last-child td{border-bottom:none}
tbody tr:hover td{background:rgba(27,97,201,0.04)}
@media (max-width:40em){.quadro thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.quadro,.quadro tbody,.quadro tr,.quadro td,.quadro tbody th{display:block;width:100%}.quadro tr{padding:12px 14px;border-bottom:1px solid var(--bl-border)}.quadro tr:last-child{border-bottom:0}.quadro td,.quadro tbody th{border:0;padding:2px 0}.quadro td:first-child{font-weight:500;margin-bottom:4px}.rolagem{overflow-x:visible}}
.rodape{margin-top:var(--bl-space-4x);border-top:1px solid var(--bl-border)}
.rodape>div{max-width:var(--largura-pagina);margin-inline:auto;padding:var(--bl-space-3x) var(--gap);color:var(--bl-text-weak);font-size:var(--bl-size-caption)}
.rodape p{margin:2px 0}
@media print{@page{size:A4 portrait;margin:18mm 16mm 16mm 20mm}body{background:#fff;color:#000;font-size:11pt;line-height:1.45}.pular-para,.ferramentas,.sumario,.trilha-linha,.rodape{display:none}.cabecalho{border:0;box-shadow:none}.cabecalho__interno{display:block;padding:0 0 8mm;text-align:center}.brasao{display:block;width:20mm;margin:0 auto 3mm}.orgao{min-width:0}.orgao__linha{color:#3a3a3a}.pagina{display:block;padding:0}main{max-width:none;padding:0;border:0;border-radius:0;box-shadow:none}main>*{max-width:none}.notas{padding:0 0 4mm;background:none;border:0;border-bottom:0.5pt solid #9a9a9a;border-radius:0}.ementa,.nota,.texto p.assinatura{color:#000}.rolagem{overflow:visible;border:0;background:none}th,td{border-bottom:0.5pt solid #9a9a9a}thead th{position:static;background:none;border-bottom:1pt solid #000}thead{display:table-header-group}.texto p{orphans:3;widows:3}.texto h2,.texto h3,.texto h4{break-after:avoid;page-break-after:avoid}tr,.ementa{break-inside:avoid;page-break-inside:avoid}a,.epigrafe a{color:#000;text-decoration:none}.texto a .rotulo{text-decoration-line:none}.texto :is(del,s,.revogado) a .rotulo,.texto a :is(del,s,.revogado) .rotulo{text-decoration-line:line-through}}
`.trim();

export const PORTAL_SCRIPT = `(function () {
"use strict";
var raiz = document.documentElement;
var guardar = function (chave, valor) {
try { localStorage.setItem(chave, valor); } catch (e) {}
};
var ler = function (chave) {
try { return localStorage.getItem(chave); } catch (e) { return null; }
};
var MIN = 0.75, MAX = 1.625, PASSO = 0.125;
var escala = parseFloat(ler("legis:escala"));
if (!isFinite(escala) || escala < MIN || escala > MAX) escala = 1;
var aplicarEscala = function () {
raiz.style.setProperty("--escala", String(escala));
var botoes = document.querySelectorAll("[data-fonte]");
for (var i = 0; i < botoes.length; i++) {
var passo = botoes[i].getAttribute("data-fonte") === "+" ? 1 : -1;
botoes[i].disabled = passo > 0 ? escala >= MAX - 0.0001 : escala <= MIN + 0.0001;
}
};
document.addEventListener("click", function (ev) {
var alvo = ev.target.closest && ev.target.closest("[data-fonte]");
if (alvo) {
escala += alvo.getAttribute("data-fonte") === "+" ? PASSO : -PASSO;
escala = Math.min(MAX, Math.max(MIN, Math.round(escala * 1000) / 1000));
aplicarEscala();
guardar("legis:escala", String(escala));
return;
}
if (ev.target.closest && ev.target.closest(".imprimir")) {
window.print();
return;
}
if (ev.target.closest && ev.target.closest('a[href^="#"]')) {
raiz.classList.add("rolagem-suave");
}
});
aplicarEscala();
var sumario = document.querySelector(".sumario");
if (sumario) {
var caixa = sumario.querySelector("details");
if (caixa) {
if (ler("legis:sumario") === "aberto" && window.matchMedia("(min-width: 64em)").matches) {
caixa.setAttribute("open", "");
}
caixa.addEventListener("toggle", function () {
guardar("legis:sumario", caixa.open ? "aberto" : "fechado");
});
}
var links = {};
var alvos = [];
var lista = sumario.querySelectorAll("a[href^='#']");
for (var j = 0; j < lista.length; j++) {
var id = decodeURIComponent(lista[j].getAttribute("href").slice(1));
var el = document.getElementById(id);
if (el) { links[id] = lista[j]; alvos.push(el); }
}
if (alvos.length && "IntersectionObserver" in window) {
var atual = null;
var observador = new IntersectionObserver(function (entradas) {
for (var k = 0; k < entradas.length; k++) {
if (!entradas[k].isIntersecting) continue;
var link = links[entradas[k].target.id];
if (!link || link === atual) continue;
if (atual) atual.removeAttribute("aria-current");
link.setAttribute("aria-current", "true");
atual = link;
}
}, { rootMargin: "-10% 0px -75% 0px", threshold: 0 });
for (var m = 0; m < alvos.length; m++) observador.observe(alvos[m]);
}
}
})();`;
