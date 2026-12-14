import { emitKeypressEvents } from 'node:readline';
import { createInterface } from 'node:readline/promises';
export const interativo = () => !!(process.stdin.isTTY && process.stdout.isTTY);
const pinta = (c) => (s) => (process.stdout.isTTY ? `\x1b[${c}m${s}\x1b[0m` : String(s));
export const negrito = pinta('1'), fraco = pinta('2'), laranja = pinta('1;38;5;208'), verde = pinta('1;32'), vermelho = pinta('1;31');
const botao = pinta('1;38;5;16;48;5;208');
export const semCodigo = (frase) => String(frase ?? '').replace(/\s*\(E-\d{3}\)\s*$/, '');
export const escrever = (linha = '') => process.stdout.write(linha + '\n');
export function caixa(linhas, destaque = laranja) {
const largura = Math.min(Math.max(...linhas.map((l) => l.length)) + 4, Math.max(20, (process.stdout.columns || 80) - 2));
escrever('');
escrever('  ┌' + '─'.repeat(largura - 2) + '┐');
linhas.forEach((l, i) => escrever('  │ ' + (i === 0 ? destaque(l.padEnd(largura - 4)) : l.padEnd(largura - 4)) + ' │'));
escrever('  └' + '─'.repeat(largura - 2) + '┘');
}
let leitor, espera, acabou = false;
const fila = [];
function proximaLinha() {
if (!leitor) {
leitor = createInterface({ input: process.stdin });
leitor.on('line', (l) => { if (espera) { const e = espera; espera = undefined; e(l); } else fila.push(l); });
leitor.on('close', () => { acabou = true; if (espera) { const e = espera; espera = undefined; e(undefined); } });
}
if (fila.length) return Promise.resolve(fila.shift());
return acabou ? Promise.resolve(undefined) : new Promise((ok) => { espera = ok; });
}
export const encerrar = () => { if (leitor) leitor.close(); };
export async function perguntar(frase) {
escrever('');
escrever('  ' + negrito(frase));
if (!interativo()) {
process.stdout.write('  > ');
const l = await proximaLinha();
escrever(l ?? '');
return l === undefined ? undefined : l.trim();
}
const rl = createInterface({ input: process.stdin, output: process.stdout });
let fechou = false;
rl.on('close', () => { fechou = true; });
try { return fechou ? undefined : (await rl.question('  > ')).trim(); } catch { return undefined; } finally { rl.close(); }
}
export async function escolher(titulo, opcoes, dica) {
escrever('');
escrever('  ' + negrito(titulo));
if (!interativo()) {
opcoes.forEach((o, i) => escrever(`  ${i + 1}. ${o}`));
for (let vez = 0; vez < 5; vez++) {
process.stdout.write('  > ');
const r = (await proximaLinha())?.trim().toLowerCase();
escrever(r ?? '');
if (r === undefined) return undefined;
const n = Number(r);
if (Number.isInteger(n) && n >= 1 && n <= opcoes.length) return n - 1;
const i = opcoes.findIndex((o) => r.length > 1 && o.toLowerCase().startsWith(r));
if (i >= 0) return i;
}
return undefined;
}
let atual = 0;
const desenhar = (primeira) => {
if (!primeira) process.stdout.write(`\x1b[${opcoes.length + 2}A\x1b[0J`);
escrever('');
opcoes.forEach((o, i) => escrever(i === atual ? '  ' + botao(` > ${o} `) : `     ${o}`));
escrever('  ' + fraco(dica));
};
desenhar(true);
emitKeypressEvents(process.stdin);
process.stdin.setRawMode(true);
process.stdin.resume();
return await new Promise((pronto) => {
const fim = (valor) => { process.stdin.off('keypress', tecla); process.stdin.setRawMode(false); process.stdin.pause(); pronto(valor); };
const tecla = (s, k = {}) => {
if (k.ctrl && (k.name === 'c' || k.name === 'd')) { escrever(''); fim(undefined); return; }
const n = Number(s);
if (Number.isInteger(n) && n >= 1 && n <= opcoes.length) { atual = n - 1; desenhar(false); fim(atual); return; }
if (k.name === 'up' || k.name === 'k') atual = atual === 0 ? opcoes.length - 1 : atual - 1;
else if (k.name === 'down' || k.name === 'j' || k.name === 'tab') atual = atual === opcoes.length - 1 ? 0 : atual + 1;
else if (k.name === 'return' || k.name === 'enter') { fim(atual); return; }
else return;
desenhar(false);
};
process.stdin.on('keypress', tecla);
});
}
export function esperar(frase) {
if (!process.stdout.isTTY) { escrever('  ' + frase); return { linha: (t) => escrever(t), parar() {} }; }
const PONTOS = ['   ', '.  ', '.. ', '...'];
let ponto = 0, segundos = 0, minutos = 0;
const quadro = () => process.stdout.write(`\r\x1b[2K  ${laranja(PONTOS[ponto])} ${frase} ${fraco(`${minutos}:${String(segundos).padStart(2, '0')}`)}`);
const anda = () => { ponto = ponto === PONTOS.length - 1 ? 0 : ponto + 1; quadro(); };
const relogio = () => { if (segundos === 59) { segundos = 0; minutos = minutos + 1; } else segundos = segundos + 1; quadro(); };
quadro();
const t = setInterval(anda, 400), r = setInterval(relogio, 1000);
return {
linha(texto) { process.stdout.write('\r\x1b[2K'); escrever(texto); quadro(); },
parar() { clearInterval(t); clearInterval(r); process.stdout.write('\r\x1b[2K'); },
};
}
export async function abrir(alvo) {
const { spawn } = await import('node:child_process');
const [cmd, args] = process.platform === 'darwin' ? ['open', [alvo]] : process.platform === 'win32' ? ['explorer.exe', [alvo]] : ['xdg-open', [alvo]];
try { const p = spawn(cmd, args, { detached: true, stdio: 'ignore' }); p.on('error', () => {}); p.unref(); } catch { }
}
