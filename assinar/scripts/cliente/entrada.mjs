#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { texto } from './lib.mjs';
const script = (nome) => fileURLToPath(new URL(`./${nome}`, import.meta.url));
const linhaDe = (l) => process.stdout.write(l + '\n');
function rodar(nome, args = [], mostrar = false) {
const r = spawnSync(process.execPath, [script(nome), ...args], { encoding: 'utf8', env: process.env, stdio: ['ignore', mostrar ? 'inherit' : 'pipe', 'inherit'] });
const linhas = (r.stdout ?? '').split('\n').filter(Boolean);
for (const l of linhas) if (!l.startsWith('PROXIMO:')) linhaDe(l);
const p = linhas.find((l) => l.startsWith('PROXIMO:'));
return { code: r.status ?? 1, proximo: p ? p.slice('PROXIMO:'.length).trim() : undefined };
}
const argumentos = (proximo) => [...proximo.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]);
const rl = createInterface({ input: process.stdin, output: process.stdout });
let fim = false;
rl.on('close', () => { fim = true; });
async function perguntar(id, vale) {
for (;;) {
if (fim) process.exit(1);
let resposta;
try { resposta = (await rl.question(texto(id) + '\n> ')).trim(); } catch { process.exit(1); }
const v = vale(resposta);
if (v !== undefined) return v;
}
}
const naLista = (...opcoes) => (r) => (opcoes.includes(r.toLowerCase()) ? r.toLowerCase() : undefined);
const email = (r) => (/^[^\s@"]+@[^\s@"]+\.[^\s@"]+$/.test(r) ? r : undefined);
const codigo = (r) => (/^\d{6}$/.test(r) ? r : undefined);
async function cadastrarEmail(proximo) {
let pedido = proximo;
let anterior;
for (let tentativas = 0; tentativas < 5; tentativas++) {
const digitado = await perguntar('ent_email', email);
const args = argumentos(pedido).filter((a) => a !== '[--confirmado]').map((a) => (a === '<email>' ? digitado : a));
if (digitado === anterior && pedido.includes('[--confirmado]')) args.push('--confirmado');
anterior = digitado;
const c = rodar('conta.mjs', args);
if (c.code !== 0 || !c.proximo) { if (c.proximo) pedido = c.proximo; continue; }
for (let vez = 0; vez < 3; vez++) {
const numero = await perguntar('ent_codigo', codigo);
const f = rodar('conta.mjs', argumentos(c.proximo).map((a) => (a === '<codigo>' ? numero : a)));
if (f.code === 0) return true;
}
}
return false;
}
async function assinar() {
const plano = await perguntar('ent_plano', naLista('pro', 'max', 'ultra'));
if (rodar('jeito.mjs', [plano, '1']).code !== 0) return 1;
const forma = await perguntar('ent_pagamento', naLista('pix', 'cartao', 'cartão'));
for (let vez = 0; ; vez++) {
const p = rodar('pagar.mjs', [forma === 'cartão' ? 'cartao' : forma]);
if (p.proximo && p.proximo.startsWith('conta codigo') && vez < 2) { if (!(await cadastrarEmail(p.proximo))) return 1; continue; }
if (p.code !== 0) return 1;
break;
}
rl.close();
for (;;) {
const a = rodar('aguardar.mjs', [], true);
if (a.code !== 3) return a.code;
}
}
async function principal() {
const menu = rodar('menu.mjs', ['--terminal']);
if (menu.code !== 0 || !menu.proximo) return menu.code;
const escolha = menu.proximo === 'escolha' ? await perguntar('ent_escolha', naLista('1', '2')) : '1';
if (escolha === '2') { rl.close(); return rodar('teste.mjs', [], true).code; }
return assinar();
}
process.exitCode = await principal();
rl.close();
