#!/usr/bin/env node
import { cabecalhos } from '../instalacao.mjs';
import { gravarEstado, lerEstado, preencher, servidor } from './lib.mjs';
const SEIS_HORAS = 6 * 3_600_000;
const CINCO_HORAS = 5 * 3_600_000;
process.on('exit', () => { process.exitCode = 0; });
setTimeout(() => process.exit(0), 2_000);
const nosso = (e) => process.env.CONTAS_AMBIENTE === 'contas' || e.jeito === 'substituir' || (!!e.gatewayUrl && String(process.env.ANTHROPIC_BASE_URL ?? '').replace(/\/+$/, '') === e.gatewayUrl.replace(/\/+$/, ''));
async function avisarUso(estado) {
const r = await fetch(servidor() + '/v1/me', { headers: { ...cabecalhos(), authorization: `Bearer ${estado.chave}` }, signal: AbortSignal.timeout(1_800) });
const corpo = r.ok ? await r.json() : null;
if (!corpo) return;
const vale = estado.avisoLimiar && Date.now() - (estado.avisoLimiarEm ?? 0) < CINCO_HORAS ? estado.avisoLimiar : 0;
if (!(Number.isInteger(corpo.aviso) && corpo.aviso > 0)) { if (estado.avisoLimiar) gravarEstado({ ...estado, avisoLimiar: undefined, avisoLimiarEm: undefined }); return; }
if (corpo.aviso <= vale) return;
gravarEstado({ ...estado, avisoLimiar: corpo.aviso, avisoLimiarEm: Date.now() });
process.stdout.write(preencher('status_aviso', { aviso: corpo.aviso }) + '\n');
}
try {
const estado = lerEstado();
if (estado.jeito === 'renovacao' && estado.chave && !estado.abriu && !(Date.now() - (estado.avisoEm ?? 0) < SEIS_HORAS)) {
gravarEstado({ ...estado, avisoEm: Date.now() });
const r = await fetch(servidor() + '/v1/me', { headers: { ...cabecalhos(), authorization: `Bearer ${estado.chave}` }, signal: AbortSignal.timeout(1_800) });
const corpo = r.ok ? await r.json() : null;
if (corpo && corpo.avisar === true && typeof corpo.frase === 'string' && !corpo.frase.includes('ck_')) process.stdout.write(corpo.frase + '\n');
else if (corpo && corpo.abreEm === undefined) gravarEstado({ ...estado, avisoEm: Date.now(), abriu: true });
}
else if (estado.chave && estado.jeito !== 'renovacao' && nosso(estado)) await avisarUso(estado);
} catch { }
process.exit(0);
