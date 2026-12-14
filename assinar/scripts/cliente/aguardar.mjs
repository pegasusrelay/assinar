#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chamar, fraseDaFalha, gravarEstado, imprimir, lerEstado, texto } from './lib.mjs';
const INTERVALO_MS = Number(process.env.CONTAS_INTERVALO_MS) || 5000;
const LIMITE_MS = Number(process.env.CONTAS_ESPERA_MS) || 600_000;
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
function configurar(jeito) {
const arg = jeito === 'substituir' ? 'substituir' : jeito === 'renovacao' ? 'renovacao' : jeito === 'dois' ? 'dois' : undefined;
if (!arg) return 0;
try {
execFileSync(process.execPath, [fileURLToPath(new URL('./configurar.mjs', import.meta.url)), arg], { env: process.env, stdio: 'inherit' });
} catch (e) { return (e && e.status) || 1; }
return 0;
}
async function sairDoTeste(estado) {
if (estado.leaseId) await chamar('DELETE', `/v1/leases/${encodeURIComponent(estado.leaseId)}`, { chave: estado.chave });
const { leaseId, passe, passeAte, teste, ...resto } = lerEstado();
void leaseId; void passe; void passeAte; void teste;
gravarEstado(resto);
}
async function principal() {
const estado = lerEstado();
if (!estado.chave || !estado.pedidoId) { imprimir(fraseDaFalha({ corpo: null })); return 1; }
const inicio = Date.now(), fim = inicio + LIMITE_MS;
const lista = async () => { const l = await chamar('GET', '/v1/pedidos', { chave: estado.chave }); return l.status === 200 && l.corpo && Array.isArray(l.corpo.pedidos) ? l.corpo.pedidos : undefined; };
const antes = await lista();
const pagos = new Set((antes ?? []).filter((p) => p.estado === 'pago').map((p) => p.id));
const novo = (p) => p.estado === 'pago' && (!pagos.has(p.id) || Date.parse(p.expiraEm) > inicio);
const outros = (antes ?? []).some((p) => p.id !== estado.pedidoId && (p.estado === 'aguardando' || novo(p)));
const outroPago = async () => (antes ? (await lista() ?? []).find((p) => p.id !== estado.pedidoId && novo(p))?.id : undefined);
let id = estado.pedidoId;
let avisou = false;
for (;;) {
const r = await chamar('GET', `/v1/pedidos/${encodeURIComponent(id)}`, { chave: estado.chave });
if (r.status !== 200 || !r.corpo) { imprimir(fraseDaFalha(r)); return 1; }
const e = r.corpo.estado;
if (e === 'pago') {
imprimir(r.corpo.frase);
if (estado.teste) await sairDoTeste(estado);
return configurar(estado.jeito);
}
const acabou = e === 'expirado' || e === 'cancelado';
const outro = id === estado.pedidoId && (outros || acabou) ? await outroPago() : undefined;
if (outro) { id = outro; continue; }
if (acabou) { imprimir(texto('c_nao_pagou')); return 2; }
if (!avisou) { imprimir(texto('c_aguardando')); avisou = true; }
if (Date.now() >= fim) break;
await dormir(INTERVALO_MS);
}
return 3;
}
process.exitCode = await principal();
