#!/usr/bin/env node
import { chamar, fraseDaFalha, gravarEstado, imprimir, lerEstado } from './lib.mjs';
async function principal() {
const [plano, numero, data] = process.argv.slice(2);
const planos = await chamar('GET', '/v1/planos');
if (planos.status !== 200 || !planos.corpo) { imprimir(fraseDaFalha(planos)); return 1; }
const jeitos = Object.entries(planos.corpo.frases.jeitos);
const escolhido = jeitos[Number(numero) - 1];
if (numero === undefined || !escolhido) {
jeitos.forEach(([, frase], i) => imprimir(`${i + 1} ${frase}`));
return numero === undefined ? 0 : 1;
}
let estado = lerEstado();
if (!estado.chave) {
const c = await chamar('POST', '/v1/clientes', { corpo: { plano } });
if (c.status !== 201 || !c.corpo) { imprimir(fraseDaFalha(c)); return 1; }
estado = { ...estado, clienteId: c.corpo.clienteId, chave: c.corpo.chave, plano };
gravarEstado(estado);
}
const r = await chamar('PUT', '/v1/me/jeito', { chave: estado.chave, corpo: { jeito: escolhido[0], ...(data === undefined ? {} : { renovaEm: data }) } });
if (r.status !== 200 || !r.corpo) { imprimir(fraseDaFalha(r)); return 1; }
gravarEstado({ ...estado, plano: plano || estado.plano, jeito: r.corpo.jeito, renovaEm: r.corpo.renovaEm ?? undefined });
imprimir(r.corpo.frase);
return 0;
}
process.exitCode = await principal();
