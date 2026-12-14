#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ATALHO, chamar, fraseDaFalha, lerEstado, pastaDeEstado, texto } from './lib.mjs';
import { noTerminal, paginaDoPix } from './qr.mjs';
import { abrir, caixa, encerrar, escolher, escrever, esperar, fraco, laranja, negrito, semCodigo, verde } from './tela.mjs';
import { cadastrarEmail, erro, mostrar, relatar, rodar, script, t } from './terminal.mjs';
async function mostrarPix(frase, codigo) {
const qr = noTerminal(codigo);
const precisa = qr.length + 9;
if (process.stdout.isTTY && process.platform === 'darwin' && (process.stdout.rows || 0) < precisa) {
process.stdout.write(`\x1b[8;${precisa};${Math.max(process.stdout.columns || 80, 80)}t`);
await new Promise((ok) => setTimeout(ok, 200));
}
escrever('');
escrever('  ' + negrito(semCodigo(frase)));
escrever('  ' + t('ent_pix_ler'));
escrever('');
escrever('  ' + codigo);
escrever('');
qr.forEach((l) => escrever('  ' + l));
if (process.stdout.isTTY && (process.stdout.rows || 0) < precisa) {
try {
const arq = join(pastaDeEstado(), 'pix.html');
writeFileSync(arq, paginaDoPix(codigo, semCodigo(frase), t('ent_pix_ler')), { mode: 0o600 });
await abrir(arq);
escrever('  ' + fraco(t('ent_pix_navegador')));
} catch { }
}
}
async function aguardar() {
const calar = new Set([texto('c_aguardando'), texto('c_configurado_substituir')]);
const anim = esperar(t('c_aguardando'));
try {
for (;;) {
const codigo = await new Promise((ok) => {
const p = spawn(process.execPath, [script('aguardar.mjs')], { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
let resto = '';
const linha = (pedaco) => {
resto += pedaco;
const partes = resto.split(/\r?\n/); resto = partes.pop();
for (const l of partes) if (l && !calar.has(l) && !l.startsWith('PROXIMO:')) anim.linha('  ' + verde(semCodigo(l)));
};
p.stdout.on('data', linha); p.stderr.on('data', linha);
p.on('close', (c) => { if (resto) linha('\n'); ok(c ?? 1); });
p.on('error', () => ok(1));
});
if (codigo !== 3) return codigo;
}
} finally { anim.parar(); }
}
function telaFinal(comando, ideias = []) {
const linhas = [t('ent_pronto'), '', '    ' + comando, ''];
if (process.env.CONTAS_JANELA_NOVA === '1') linhas.push(t('ent_janela_nova'));
caixa(linhas, verde);
escrever('  ' + fraco(t('ent_primeira_vez')));
if (ideias.length) { escrever(''); escrever('  ' + negrito(t('ent_ideias'))); ideias.forEach((i) => escrever('   - ' + semCodigo(i))); }
escrever('');
}
function testar(sugestoes) {
const r = rodar('teste.mjs');
if (r.code !== 0) { relatar(r); return undefined; }
r.linhas.filter((l) => l !== texto('teste_configurado')).forEach(mostrar);
telaFinal(ATALHO, sugestoes);
return 0;
}
async function assinar(planos, comEmail) {
const i = await escolher(t('ent_qual_plano'), planos.map((p) => semCodigo(p.frase)), t('ent_setas'));
if (i === undefined) return 1;
const f = await escolher(t('ent_como_pagar'), [t('ent_op_pix'), t('ent_op_cartao')], t('ent_setas'));
if (f === undefined) return 1;
if (comEmail && !lerEstado().chave && !(await cadastrarEmail(undefined, planos[i].id))) return 1;
const j = rodar('jeito.mjs', [planos[i].id, '1']);
if (j.code !== 0) { relatar(j); return 1; }
const forma = f === 0 ? 'pix' : 'cartao';
let p;
for (let vez = 0; ; vez++) {
p = rodar('pagar.mjs', [forma]);
if (p.proximo && p.proximo.startsWith('conta codigo') && vez < 2) {
p.linhas.forEach(mostrar);
const cadastro = await cadastrarEmail(p.proximo);
if (!cadastro) return 1;
if (cadastro === 'outro') {
const j2 = rodar('jeito.mjs', [planos[i].id, '1']);
if (j2.code !== 0) { relatar(j2); return 1; }
}
continue;
}
if (p.code !== 0) { relatar(p); return 1; }
break;
}
const [frase, instrucao] = p.linhas;
if (forma === 'pix' && instrucao) await mostrarPix(frase, instrucao);
else {
escrever('');
escrever('  ' + negrito(semCodigo(frase)));
if (instrucao) { escrever('  ' + t('ent_cartao_abrir')); escrever('  ' + laranja(instrucao)); if (process.stdout.isTTY) await abrir(instrucao); }
}
escrever('');
const c = await aguardar();
if (c === 0) telaFinal('claude');
return c;
}
async function principal() {
const estado = lerEstado();
if (estado.chave) {
const p = await chamar('GET', '/v1/pedidos', { chave: estado.chave });
if (p.status === 200 && p.corpo && (p.corpo.frases ?? []).length > 0) { relatar(rodar('status.mjs')); return 0; }
}
const [r, tt, ce] = await Promise.all([chamar('GET', '/v1/planos'), chamar('GET', '/teste/v1/entrada'), chamar('GET', '/conta/v1/entrada')]);
if (r.status !== 200 || !r.corpo) { erro(fraseDaFalha(r)); return 1; }
caixa([semCodigo(r.corpo.frases.produto)]);
const teste = tt.status === 200 && tt.corpo && tt.corpo.ligado === true && !estado.teste && !estado.pedidoId ? tt.corpo : null;
if (teste) {
escrever('');
escrever('  ' + fraco(semCodigo(teste.descricao)));
const e = await escolher(t('ent_o_que'), [t('ent_op_assinar'), t('ent_op_testar')], t('ent_setas'));
if (e === undefined) return 1;
if (e === 1) { const t = testar(Array.isArray(teste.sugestoes) ? teste.sugestoes.slice(0, 3) : []); if (t !== undefined) return t; }
}
return assinar(r.corpo.planos, ce.status === 200 && ce.corpo?.ligado === true);
}
process.exitCode = await principal();
encerrar();
