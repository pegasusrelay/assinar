import { createHash } from 'node:crypto';
import { chmodSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync, writeSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { cabecalhos } from '../instalacao.mjs';
const TEXTOS = JSON.parse(readFileSync(new URL('./textos.json', import.meta.url), 'utf8'));
const CONFIG = new URL('../../config.json', import.meta.url);
const TEMPO_MS = 15_000;
const CAMPOS = ['clienteId', 'chave', 'plano', 'jeito', 'renovaEm', 'pedidoId', 'leaseId', 'passe', 'passeAte', 'gatewayUrl', 'configHash', 'avisoEm', 'abriu', 'barraEm', 'barraLinha', 'avisoLimiar', 'avisoLimiarEm', 'teste', 'desfeito'];
export const texto = (id) => TEXTOS[id];
export const preencher = (id, valores) => TEXTOS[id].replace(/\{(\w+)\}/g, (_, k) => valores[k]);
export const ATALHO = 'claudeacc';
export const pastaDoAtalho = () => process.env.CONTAS_BIN_DIR || join(homedir(), '.local', 'bin');
export const caminhoDoAtalho = () => join(pastaDoAtalho(), process.platform === 'win32' ? ATALHO + '.cmd' : ATALHO);
export const pastaDoAmbiente = () => join(caminhoDaPasta(), 'claude');
export function cacheUmaHora() {
if (process.env.CONTAS_CACHE_UMA_HORA !== undefined) return process.env.CONTAS_CACHE_UMA_HORA === '1';
try { return JSON.parse(readFileSync(CONFIG, 'utf8')).cacheUmaHora === true; } catch { return false; }
}
export function servidor() {
return (process.env.CLAUDE_PLUGIN_OPTION_SERVIDOR || process.env.CONTAS_SERVIDOR || JSON.parse(readFileSync(CONFIG, 'utf8')).servidor).replace(/\/+$/, '');
}
export async function chamar(metodo, caminho, { chave, corpo } = {}) {
const headers = cabecalhos(!!chave);
if (chave) headers.authorization = `Bearer ${chave}`;
if (corpo !== undefined) headers['content-type'] = 'application/json';
let r;
try {
r = await fetch(servidor() + caminho, { method: metodo, headers, body: corpo === undefined ? undefined : JSON.stringify(corpo), signal: AbortSignal.timeout(TEMPO_MS) });
} catch {
return { status: 0, corpo: null, rede: true };
}
let json = null;
try { json = await r.json(); } catch { }
return { status: r.status, corpo: json };
}
export async function faltaEmail(papel, chave) {
const r = await chamar('GET', '/conta/v1/entrada', { chave });
if (r.status !== 200 || !r.corpo || r.corpo.emailLigado !== false) return false;
imprimir(r.corpo.mensagem);
imprimir(`PROXIMO: conta codigo --papel ${papel} --email <email>`);
return true;
}
export function fraseDaFalha(r) {
if (r.rede) return texto('casca_sem_conexao');
const msg = r.corpo && r.corpo.error && r.corpo.error.message;
return typeof msg === 'string' ? msg : texto('casca_servidor_fora');
}
export const caminhoDaPasta = () => process.env.CONTAS_HOME || join(homedir(), '.config', ATALHO);
export function pastaDeEstado() {
const p = caminhoDaPasta();
mkdirSync(p, { recursive: true, mode: 0o700 });
chmodSync(p, 0o700);
return p;
}
export function lerEstado() {
const arq = join(caminhoDaPasta(), 'estado.json');
let st;
try { st = lstatSync(arq); } catch { return {}; }
if (!st.isFile() || (process.platform !== 'win32' && (st.mode & 0o077) !== 0) || (typeof process.getuid === 'function' && st.uid !== process.getuid())) {
writeSync(2, texto('casca_servidor_fora') + '\n');
process.exit(1);
}
try { return JSON.parse(readFileSync(arq, 'utf8')); } catch { return {}; }
}
export function gravarEstado(obj) {
const arq = join(pastaDeEstado(), 'estado.json');
const tmp = arq + '.tmp';
const limpo = {};
for (const c of CAMPOS) if (obj[c] !== undefined) limpo[c] = obj[c];
rmSync(tmp, { force: true });
writeFileSync(tmp, JSON.stringify(limpo) + '\n', { mode: 0o600, flag: 'wx' });
chmodSync(tmp, 0o600);
renameSync(tmp, arq);
}
export function imprimir(frase) {
if (typeof frase !== 'string' || frase.includes('ck_')) return;
process.stdout.write(frase + '\n');
}
export const caminhoSettings = () => join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'settings.json');
export const hashDe = (dados) => createHash('sha256').update(dados).digest('hex');
export function gravarAtomico(arq, dados, modo = 0o600) {
mkdirSync(dirname(arq), { recursive: true });
const tmp = arq + '.tmp';
rmSync(tmp, { force: true });
writeFileSync(tmp, dados, { mode: modo, flag: 'wx' });
chmodSync(tmp, modo);
renameSync(tmp, arq);
}
export const caminhoCopia = () => join(caminhoDaPasta(), 'copia-settings.json');
export function substituido() {
try { return /chave\.mjs"$/.test(JSON.parse(readFileSync(caminhoSettings(), 'utf8')).apiKeyHelper); } catch { return false; }
}
