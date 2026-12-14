#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chamar, fraseDaFalha, imprimir, lerEstado } from './lib.mjs';
async function principal() {
const { chave } = lerEstado();
if (!chave) { imprimir(fraseDaFalha({ corpo: null })); return 1; }
const lista = await chamar('GET', '/v1/pedidos', { chave });
if (lista.status !== 200 || !lista.corpo) { imprimir(fraseDaFalha(lista)); return 1; }
const pago = (lista.corpo.pedidos ?? []).find((p) => p.estado === 'pago');
let reembolsou = false;
if (pago) {
const r = await chamar('POST', `/v1/pedidos/${encodeURIComponent(pago.id)}/reembolso`, { chave });
if (r.status === 200 && r.corpo) reembolsou = r.corpo.estado === 'reembolsado' || r.corpo.estado === 'reembolso_em_andamento';
else if (r.status !== 409) { imprimir(fraseDaFalha(r)); return 1; }
}
const c = await chamar('POST', '/v1/me/cancelar', { chave });
if (c.status !== 200 || !c.corpo) { imprimir(fraseDaFalha(c)); return 1; }
imprimir(c.corpo.frase);
if (reembolsou) {
try { execFileSync(process.execPath, [fileURLToPath(new URL('./desfazer.mjs', import.meta.url))], { env: process.env, stdio: 'inherit' }); } catch (e) { return (e && e.status) || 1; }
}
return 0;
}
process.exitCode = await principal();
