#!/usr/bin/env node
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { chamar, faltaEmail, fraseDaFalha, gravarEstado, imprimir, lerEstado, pastaDeEstado, texto } from './lib.mjs';
import { paginaDoPix } from './qr.mjs';
import { abrir, semCodigo } from './tela.mjs';
async function principal() {
const [metodo, ...resto] = process.argv.slice(2);
const renovar = resto.includes('--renovar');
const plano = (resto.find((a) => a.startsWith('--plano=')) || '').slice(8) || undefined;
const estado = lerEstado();
if (!estado.chave) { imprimir(fraseDaFalha({ corpo: null })); return 1; }
if (await faltaEmail('cliente', estado.chave)) return 1;
const qual = plano || (renovar ? undefined : estado.plano);
const inicio = !renovar && estado.jeito === 'renovacao' && estado.renovaEm ? `${estado.renovaEm}T00:00:00-03:00` : undefined;
const corpo = { metodo, ...(qual ? { plano: qual } : {}) };
let r = await chamar('POST', '/v1/pedidos', { chave: estado.chave, corpo: inicio ? { ...corpo, inicio } : corpo });
if (inicio && r.status === 400 && r.corpo && r.corpo.error && r.corpo.error.code === 'E-036') r = await chamar('POST', '/v1/pedidos', { chave: estado.chave, corpo });
if ((r.status !== 200 && r.status !== 201) || !r.corpo) { imprimir(fraseDaFalha(r)); return 1; }
gravarEstado({ ...estado, pedidoId: r.corpo.id });
imprimir(r.corpo.frase);
const i = r.corpo.instrucao;
if (i) imprimir(i.copiaECola ?? i.url);
if (i && resto.includes('--abrir')) {
if (i.copiaECola) {
const arq = join(pastaDeEstado(), 'pix.html');
writeFileSync(arq, paginaDoPix(i.copiaECola, semCodigo(r.corpo.frase), semCodigo(texto('ent_pix_ler'))), { mode: 0o600 });
await abrir(arq);
imprimir(texto('ent_pix_navegador'));
} else if (i.url) await abrir(i.url);
}
return 0;
}
process.exitCode = await principal();
