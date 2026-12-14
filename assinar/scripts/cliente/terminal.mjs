import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lerEstado, texto } from './lib.mjs';
import { escrever, esperar, perguntar, semCodigo, vermelho } from './tela.mjs';
export const script = (nome) => fileURLToPath(new URL(`./${nome}`, import.meta.url));
export const t = (id) => semCodigo(texto(id));
export const mostrar = (l) => escrever('  ' + semCodigo(l));
export const erro = (l) => escrever('  ' + vermelho(l));
export function rodar(nome, args = []) {
const r = spawnSync(process.execPath, [script(nome), ...args], { encoding: 'utf8', env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
const todas = `${r.stdout ?? ''}${r.stderr ?? ''}`.split(/\r?\n/).filter(Boolean);
const p = todas.find((l) => l.startsWith('PROXIMO:'));
return { code: r.status ?? 1, linhas: todas.filter((l) => !l.startsWith('PROXIMO:')), proximo: p ? p.slice('PROXIMO:'.length).trim() : undefined };
}
export function relatar(r) {
if (r.code === 0) { r.linhas.forEach(mostrar); return; }
r.linhas.slice(0, -1).forEach(mostrar);
if (r.linhas.length) erro(r.linhas.at(-1));
}
const argumentos = (proximo) => [...proximo.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]);
const ehEmail = (r) => /^[^\s@"]+@[^\s@"]+\.[^\s@"]+$/.test(r ?? '');
const recusa = (r, codigo) => r.code !== 0 && (r.linhas.at(-1) ?? '').endsWith(`(${codigo})`);
async function pedirCodigo(args) {
let c = rodar('conta.mjs', args);
if (recusa(c, 'E-304')) {
const anim = esperar(semCodigo(c.linhas.at(-1)));
await new Promise((ok) => setTimeout(ok, 61 * 1000));
anim.parar();
c = rodar('conta.mjs', args);
}
relatar(c);
return c;
}
async function confirmar(proximo) {
const antes = lerEstado().chave;
for (let tentativa = 0; tentativa < 3; tentativa++) {
const numero = await perguntar(t('ent_codigo'));
if (numero === undefined) return false;
if (!/^\d{6}$/.test(numero)) continue;
const f = rodar('conta.mjs', argumentos(proximo).map((a) => (a === '<codigo>' ? numero : a)));
if (recusa(f, 'E-319')) return 'em_uso';
relatar(f);
if (f.code === 0 || lerEstado().chave !== antes) return true;
}
return false;
}
export async function cadastrarEmail(pedido, plano) {
let linha = pedido ?? `conta codigo --papel cliente --email <email> --plano ${plano} --outro`, anterior;
if (!pedido) mostrar(texto('conta_pedir_email'));
for (let vez = 0; vez < 5; vez++) {
const digitado = await perguntar(t('ent_email'));
if (digitado === undefined) return false;
if (!ehEmail(digitado)) continue;
const args = argumentos(linha).filter((a) => a !== '[--confirmado]').map((a) => (a === '<email>' ? digitado : a));
if (digitado === anterior && linha.includes('[--confirmado]')) args.push('--confirmado');
anterior = digitado;
const c = await pedirCodigo(args);
if (c.code !== 0 || !c.proximo) { if (c.proximo) linha = c.proximo; continue; }
const r = await confirmar(c.proximo);
if (r === 'em_uso') {
const o = await pedirCodigo(['codigo', '--email', digitado, '--outro']);
return o.code === 0 && o.proximo && (await confirmar(o.proximo)) === true ? 'outro' : false;
}
return r && (pedido ? true : 'outro');
}
return false;
}
