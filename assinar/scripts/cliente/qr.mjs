const tabela = (letras) => [...letras].map((c) => c.charCodeAt(0) - 48);
const ECC = tabela('7:?DJBDHNBDHJNFHLNLLLLNNJLNNNNNNNNNNNNNN');
const BLOCOS = tabela('11111222244444666678899:<<<=>?@ABCCDEFHI');
const bit = (x, i) => ((x >>> i) & 1) !== 0;
function modulosDeDados(v) {
let r = (16 * v + 128) * v + 64;
if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (5 * 5 * n - 10) * n - 55; if (v >= 7) r -= 36; }
return r;
}
const palavras = (v) => Math.floor(modulosDeDados(v) / 8);
function mul(x, y) {
let z = 0;
for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
return z & 0xff;
}
function divisor(grau) {
const r = new Array(grau).fill(0); r[grau - 1] = 1;
let raiz = 1;
for (let i = 0; i < grau; i++) {
for (let j = 0; j < grau; j++) { r[j] = mul(r[j], raiz); if (j + 1 < grau) r[j] ^= r[j + 1]; }
raiz = mul(raiz, 2);
}
return r;
}
function resto(dados, div) {
const r = div.map(() => 0);
for (const b of dados) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); }
return r;
}
function palavrasFinais(bytes, v) {
const cc = v <= 9 ? 8 : 16;
const bits = [];
const por = (valor, n) => { for (let i = n - 1; i >= 0; i--) bits.push((valor >>> i) & 1); };
por(4, 4); por(bytes.length, cc); for (const b of bytes) por(b, 8);
const cap = (palavras(v) - ECC[v - 1] * BLOCOS[v - 1]) * 8;
por(0, Math.min(4, cap - bits.length));
por(0, (8 - (bits.length % 8)) % 8);
for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) por(p, 8);
const dados = [];
for (let i = 0; i < bits.length; i += 8) dados.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
const nb = BLOCOS[v - 1], ne = ECC[v - 1], total = palavras(v), curtos = nb - (total % nb), tamCurto = Math.floor(total / nb);
const div = divisor(ne), blocos = [];
for (let i = 0, k = 0; i < nb; i++) {
const d = dados.slice(k, k + tamCurto - ne + (i < curtos ? 0 : 1)); k += d.length;
const e = resto(d, div);
if (i < curtos) d.push(0);
blocos.push(d.concat(e));
}
const fim = [];
for (let i = 0; i < blocos[0].length; i++) blocos.forEach((b, j) => { if (i !== tamCurto - ne || j >= curtos) fim.push(b[i]); });
return fim;
}
function alinhamentos(v) {
if (v === 1) return [];
const n = Math.floor(v / 7) + 2, passo = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, r = [6];
for (let pos = v * 4 + 10; r.length < n; pos -= passo) r.splice(1, 0, pos);
return r;
}
export function gerar(texto, mascara) {
const bytes = [...Buffer.from(String(texto), 'utf8')];
let v = 1;
while (4 + (v <= 9 ? 8 : 16) + bytes.length * 8 > (palavras(v) - ECC[v - 1] * BLOCOS[v - 1]) * 8) if (++v > ECC.length) throw new RangeError('texto grande demais para um QR Code');
const n = v * 4 + 17;
const m = Array.from({ length: n }, () => new Array(n).fill(false));
const f = Array.from({ length: n }, () => new Array(n).fill(false));
const pf = (x, y, escuro) => { m[y][x] = escuro; f[y][x] = true; };
for (let i = 0; i < n; i++) { pf(6, i, i % 2 === 0); pf(i, 6, i % 2 === 0); }
for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
if (x >= 0 && x < n && y >= 0 && y < n) pf(x, y, d !== 2 && d !== 4);
}
}
const al = alinhamentos(v);
al.forEach((a, i) => al.forEach((b, j) => {
if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) pf(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
}));
const formato = (mk) => {
const d = (1 << 3) | mk;
let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
const b = ((d << 10) | r) ^ 0x5412;
for (let i = 0; i <= 5; i++) pf(8, i, bit(b, i));
pf(8, 7, bit(b, 6)); pf(8, 8, bit(b, 7)); pf(7, 8, bit(b, 8));
for (let i = 9; i <= 14; i++) pf(14 - i, 8, bit(b, i));
for (let i = 0; i < 8; i++) pf(n - 1 - i, 8, bit(b, i));
for (let i = 8; i <= 14; i++) pf(8, n - 14 - 1 + i, bit(b, i));
pf(8, n - 8, true);
};
formato(0);
if (v >= 7) {
let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
const b = (v << 12) | r;
for (let i = 0; i < 18; i++) { const a = n - 11 + (i % 3), c = Math.floor(i / 3); pf(a, c, bit(b, i)); pf(c, a, bit(b, i)); }
}
const dados = palavrasFinais(bytes, v);
let i = 0;
for (let dir = n - 1; dir >= 1; dir -= 2) {
if (dir === 6) dir = 5;
for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) {
const x = dir - j, y = ((dir + 1) & 2) === 0 ? n - 1 - k : k;
if (!f[y][x] && i < dados.length * 8) { m[y][x] = bit(dados[i >>> 3], 7 - (i & 7)); i++; }
}
}
const mascarar = (mk) => {
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
if (f[y][x]) continue;
const t = [(x + y) % 2, y % 2, x % 3, (x + y) % 3, (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x * y) % 2 + (x * y) % 3, ((x * y) % 2 + (x * y) % 3) % 2, ((x + y) % 2 + (x * y) % 3) % 2][mk];
if (t === 0) m[y][x] = !m[y][x];
}
};
let melhor = mascara;
if (melhor === undefined) {
let menor = Infinity;
for (let mk = 0; mk < 8; mk++) { mascarar(mk); formato(mk); const p = penalidade(m); if (p < menor) { menor = p; melhor = mk; } mascarar(mk); }
}
mascarar(melhor); formato(melhor);
return m;
}
function penalidade(m) {
const n = m.length, em = (y, x) => y >= 0 && y < n && x >= 0 && x < n && m[y][x];
let p = 0, escuros = 0;
for (let a = 0; a < n; a++) for (const get of [(b) => m[a][b], (b) => m[b][a]]) {
let corrida = 1;
for (let b = 1; b < n; b++) { if (get(b) === get(b - 1)) { corrida++; if (corrida === 5) p += 3; else if (corrida > 5) p++; } else corrida = 1; }
}
const padrao = [1, 0, 1, 1, 1, 0, 1];
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
if (m[y][x]) escuros++;
if (y < n - 1 && x < n - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
for (const [dy, dx] of [[0, 1], [1, 0]]) {
if (!padrao.every((c, k) => em(y + dy * k, x + dx * k) === (c === 1))) continue;
const claro = (de, ate) => { for (let k = de; k < ate; k++) if (em(y + dy * k, x + dx * k)) return false; return true; };
if (claro(-4, 0) || claro(7, 11)) p += 4 * 10;
}
}
p += (Math.ceil(Math.abs(escuros * 20 - n * n * 10) / (n * n)) - 1) * 10;
return p;
}
export function noTerminal(texto) {
const m = gerar(texto), n = m.length, q = 2;
const e = (x, y) => x >= 0 && x < n && y >= 0 && y < n && m[y][x];
const linhas = [];
for (let y = -q; y < n + q; y += 2) {
let l = '';
for (let x = -q; x < n + q; x++) { const a = e(x, y), b = e(x, y + 1); l += a && b ? '█' : a ? '▀' : b ? '▄' : ' '; }
linhas.push(`\x1b[38;5;16;48;5;231m${l}\x1b[0m`);
}
return linhas;
}
export function svg(texto) {
const m = gerar(texto), n = m.length, t = n + 8;
let d = '';
m.forEach((linha, y) => linha.forEach((c, x) => { if (c) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
return `<svg viewBox="0 0 ${t} ${t}" shape-rendering="crispEdges"><rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
const html = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function paginaDoPix(codigo, frase, instrucao) {
return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pix</title>
<style>body{font:16px/1.5 system-ui,sans-serif;background:#f4f4f5;color:#18181b;display:grid;place-items:center;min-height:100vh;margin:0}main{background:#fff;border-radius:16px;padding:28px;max-width:420px;box-shadow:0 2px 12px #0001;text-align:center}
h1{font-size:20px;margin:0 0 16px}svg{width:100%;max-width:320px;height:auto}textarea{width:100%;box-sizing:border-box;height:84px;font:12px ui-monospace,monospace;border:1px solid #d4d4d8;border-radius:8px;padding:8px;resize:none}
button{margin-top:10px;background:#ea580c;color:#fff;border:0;border-radius:8px;padding:12px 18px;font-size:16px;font-weight:bold;cursor:pointer;width:100%}</style>
<main><h1>${html(frase)}</h1>${svg(codigo)}<p>${html(instrucao)}</p><textarea id="c" readonly>${html(codigo)}</textarea><button onclick="navigator.clipboard.writeText(document.getElementById('c').value).then(()=>{this.textContent='✓'})">Copiar</button></main></html>
`;
}
