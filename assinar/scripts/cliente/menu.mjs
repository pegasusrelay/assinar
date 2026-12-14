#!/usr/bin/env node
import { chamar, faltaEmail, fraseDaFalha, imprimir, lerEstado, texto } from './lib.mjs';
const terminal = process.argv.includes('--terminal');
async function principal() {
const estado = lerEstado();
if (estado.chave) {
const p = await chamar('GET', '/v1/pedidos', { chave: estado.chave });
if (p.status === 200 && p.corpo && (p.corpo.frases ?? []).length > 0) {
await import('./status.mjs');
await faltaEmail('cliente', estado.chave);
return process.exitCode ?? 0;
}
}
const [r, t, e] = await Promise.all([chamar('GET', '/v1/planos'), chamar('GET', '/teste/v1/entrada'), chamar('GET', '/conta/v1/entrada')]);
const outro = () => { if (!estado.chave && e.status === 200 && e.corpo && e.corpo.ligado === true) imprimir(e.corpo.mensagem); };
if (r.status !== 200 || !r.corpo) { imprimir(fraseDaFalha(r)); return 1; }
imprimir(r.corpo.frases.produto);
for (const p of r.corpo.planos) imprimir(p.frase);
if (!terminal) imprimir(r.corpo.frases.pergunta);
const teste = t.status === 200 && t.corpo && t.corpo.ligado === true && !estado.teste && !estado.pedidoId ? t.corpo : null;
if (!teste) { if (terminal) imprimir('PROXIMO: plano'); else { imprimir(texto('c_menu_opcoes')); outro(); } return 0; }
if (!terminal) imprimir(texto('teste_menu_opcoes'));
imprimir(teste.descricao);
for (const s of Array.isArray(teste.sugestoes) ? teste.sugestoes.slice(0, 3) : []) imprimir(s);
if (terminal) imprimir('PROXIMO: escolha'); else outro();
return 0;
}
process.exitCode = await principal();
