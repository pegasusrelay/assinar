#!/usr/bin/env node
import { writeSync } from 'node:fs';
import { chamar, fraseDaFalha, gravarEstado, lerEstado } from './lib.mjs';
const MARGEM_MS = 2 * 60_000;
function falhar(frase) {
if (typeof frase === 'string' && !frase.includes('ck_')) writeSync(2, frase + '\n');
return 1;
}
const ate = (corpo) => Date.now() + Number(corpo.remainingSeconds) * 1000;
function entregar(estado, leaseId, passe, passeAte, gatewayUrl = estado.gatewayUrl) {
gravarEstado({ ...estado, leaseId, passe, passeAte, gatewayUrl });
writeSync(1, passe + '\n');
return 0;
}
async function renovar(estado, leaseId) {
const r = await chamar('GET', `/v1/leases/${encodeURIComponent(leaseId)}`, { chave: estado.chave });
if (r.rede) return falhar(fraseDaFalha(r));
if (r.status !== 200 || !r.corpo || r.corpo.state !== 'active' || !(r.corpo.remainingSeconds > 0)) return undefined;
return entregar(estado, leaseId, estado.passe, ate(r.corpo));
}
async function principal() {
const estado = lerEstado();
if (!estado.chave) return falhar(fraseDaFalha({ corpo: null }));
if (estado.leaseId && estado.passe && estado.passeAte > Date.now() + MARGEM_MS) {
const feito = await renovar(estado, estado.leaseId);
if (feito !== undefined) return feito;
}
const r = await chamar('POST', '/v1/leases', { chave: estado.chave, corpo: { mode: 'local' } });
const passe = r.corpo && r.corpo.access && r.corpo.access.token;
if (r.status === 201 && typeof passe === 'string' && passe.startsWith('lt_')) return entregar(estado, r.corpo.leaseId, passe, ate(r.corpo), r.corpo.access.gatewayUrl);
if (r.status === 409 && estado.passe) {
const me = await chamar('GET', '/v1/me', { chave: estado.chave });
const viva = me.status === 200 && me.corpo && me.corpo.activeLease ? me.corpo.activeLease.leaseId : undefined;
if (typeof viva === 'string' && (!estado.leaseId || estado.leaseId === viva)) {
const feito = await renovar(estado, viva);
if (feito !== undefined) return feito;
}
}
return falhar(fraseDaFalha(r));
}
process.exitCode = await principal();
