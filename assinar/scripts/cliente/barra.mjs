#!/usr/bin/env node
import { cabecalhos } from '../instalacao.mjs';
import { gravarEstado, lerEstado, preencher, servidor } from './lib.mjs';
const UM_MINUTO = 60_000;
process.on('exit', () => { process.exitCode = 0; });
setTimeout(() => process.exit(0), 2_500);
function linhaDe(corpo) {
const { cincoHoras, semana } = corpo.uso ?? {};
const partes = [];
if (Number.isInteger(cincoHoras?.pct) && Number.isInteger(semana?.pct)) partes.push(preencher('status_uso', { cincoHoras: cincoHoras.pct, semana: semana.pct }));
if (Number.isInteger(corpo.aviso) && corpo.aviso > 0) partes.push(preencher('status_aviso', { aviso: corpo.aviso }));
return partes.join(' ');
}
try {
const estado = lerEstado();
let linha = typeof estado.barraLinha === 'string' ? estado.barraLinha : '';
if (estado.chave && !(Date.now() - (estado.barraEm ?? 0) < UM_MINUTO)) {
gravarEstado({ ...estado, barraEm: Date.now() });
try {
const r = await fetch(servidor() + '/v1/me', { headers: { ...cabecalhos(), authorization: `Bearer ${estado.chave}` }, signal: AbortSignal.timeout(2_000) });
if (r.ok) {
linha = linhaDe(await r.json());
gravarEstado({ ...lerEstado(), barraEm: Date.now(), barraLinha: linha });
}
} catch { }
}
if (estado.chave && linha && !linha.includes('ck_') && !linha.includes('\n')) process.stdout.write(linha + '\n');
} catch { }
process.exit(0);
