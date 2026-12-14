#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chamar, fraseDaFalha, gravarEstado, imprimir, lerEstado } from './lib.mjs';
const q = (v) => `"${v}"`;
const papel = 'cliente';
export async function conta([acao, ...args]) {
const o = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) o[args[i].slice(2)] = args[i + 1] !== undefined && !args[i + 1].startsWith('--') ? args[++i] : true;
const resto = (o.plano ? ` --plano ${o.plano}` : '') + (o.outro ? ' --outro' : '');
if (acao === 'codigo') {
const r = await chamar('POST', '/conta/v1/codigo', { corpo: { papel, email: o.email, ...(o.confirmado ? { confirmado: true } : {}) } });
if (r.status === 202 && r.corpo) {
imprimir(r.corpo.mensagem);
imprimir(`PROXIMO: conta confirmar --papel ${papel} --email ${q(o.email)}${resto} --codigo <codigo>`);
return 0;
}
imprimir(fraseDaFalha(r));
if (r.corpo && typeof r.corpo.sugestao === 'string') {
imprimir(r.corpo.sugestao);
imprimir(`PROXIMO: conta codigo --papel ${papel} --email <email>${resto}${r.corpo.podeManter ? ' [--confirmado]' : ''}`);
}
return 1;
}
if (acao !== 'confirmar') { imprimir(fraseDaFalha({ corpo: null })); return 1; }
const estado = lerEstado();
const chave = o.outro ? undefined : estado.chave;
const r = await chamar('POST', '/conta/v1/confirmar', { chave, corpo: { papel, email: o.email, codigo: String(o.codigo ?? ''), ...(o.plano ? { plano: o.plano } : {}) } });
if ((r.status !== 200 && r.status !== 201) || !r.corpo) { imprimir(fraseDaFalha(r)); return 1; }
const c = r.corpo;
if (c.chave) gravarEstado({ chave: c.chave, plano: o.plano || estado.plano, ...(c.jeito ? { jeito: c.jeito, renovaEm: c.renovaEm ?? undefined } : { jeito: estado.jeito, renovaEm: estado.renovaEm }) });
for (const m of Array.isArray(c.mensagens) ? c.mensagens : []) imprimir(m);
if (!c.jeito) return 0;
try { execFileSync(process.execPath, [fileURLToPath(new URL('./configurar.mjs', import.meta.url)), c.jeito], { env: process.env, stdio: 'inherit' }); } catch (e) { return (e && e.status) || 1; }
return 0;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
const args = process.argv.slice(2);
process.exitCode = await conta(args[0] === 'conta' ? args.slice(1) : args);
}
