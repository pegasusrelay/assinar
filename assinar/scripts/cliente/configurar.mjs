#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cacheUmaHora, caminhoCopia, caminhoDoAtalho, chamar, caminhoSettings, gravarAtomico, gravarEstado, hashDe, imprimir, lerEstado, pastaDeEstado, pastaDoAmbiente, pastaDoAtalho, preencher, texto } from './lib.mjs';
const CHAVE = fileURLToPath(new URL('./chave.mjs', import.meta.url));
const BARRA = fileURLToPath(new URL('./barra.mjs', import.meta.url));
const TTL = '3000000';
const CACHE_1H = { ENABLE_PROMPT_CACHING_1H: '1', CLAUDE_CODE_PROMPT_CACHE_TTL: '1h' };
const ENV_PROPRIAS = ['ANTHROPIC_BASE_URL', 'CLAUDE_CODE_API_KEY_HELPER_TTL_MS', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_API_KEY', ...Object.keys(CACHE_1H)];
function garantirGateway(estado) {
if (estado.gatewayUrl) return estado;
try { execFileSync(process.execPath, [CHAVE], { env: process.env, stdio: ['ignore', 'ignore', 'pipe'] }); } catch (e) {
const frase = String((e && e.stderr) || '').trim();
imprimir(frase || texto('casca_servidor_fora'));
return null;
}
return lerEstado();
}
function substituir() {
const alvo = caminhoSettings();
const existia = existsSync(alvo);
const bruto = existia ? readFileSync(alvo) : null;
let obj = {};
if (existia) {
try { obj = JSON.parse(bruto.toString('utf8')); } catch { obj = null; }
if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) { imprimir(texto('casca_servidor_fora')); return 1; }
}
const estado = garantirGateway(lerEstado());
if (!estado || !estado.gatewayUrl) return 1;
const copia = caminhoCopia();
if (!existsSync(copia)) {
const env = obj.env && typeof obj.env === 'object' ? obj.env : {};
const anteriores = { env: {}, apiKeyHelper: obj.apiKeyHelper };
for (const k of ENV_PROPRIAS) if (env[k] !== undefined) anteriores.env[k] = env[k];
gravarAtomico(copia, JSON.stringify({ existia, modo: existia ? statSync(alvo).mode & 0o777 : undefined, conteudo: bruto ? bruto.toString('base64') : undefined, anteriores }) + '\n');
}
const env = { ...(obj.env && typeof obj.env === 'object' ? obj.env : {}) };
delete env.ANTHROPIC_AUTH_TOKEN; delete env.ANTHROPIC_API_KEY;
env.ANTHROPIC_BASE_URL = estado.gatewayUrl;
env.CLAUDE_CODE_API_KEY_HELPER_TTL_MS = TTL;
if (cacheUmaHora()) Object.assign(env, CACHE_1H);
const novo = { ...obj, env, apiKeyHelper: `node "${CHAVE}"` };
if (obj.statusLine === undefined && existsSync(BARRA)) novo.statusLine = { type: 'command', command: `node "${BARRA}"` };
const saida = JSON.stringify(novo, null, 2) + '\n';
gravarAtomico(alvo, saida, existia ? statSync(alvo).mode & 0o777 : 0o600);
gravarEstado({ ...estado, configHash: hashDe(saida), desfeito: undefined });
imprimir(texto(process.env.CLAUDE_CODE_ENTRYPOINT === 'claude-desktop' ? 'cl_substituir_app' : 'c_configurado_substituir'));
return 0;
}
const q = (t) => `'${String(t).replace(/'/g, `'\\''`)}'`;
function atalho(pasta) {
const falta = texto('cl_sem_claude');
if (process.platform === 'win32') {
return `@echo off\r\nset "CLAUDE_CONFIG_DIR=${pasta}"\r\nset "CONTAS_AMBIENTE=contas"\r\nwhere claude >nul 2>nul && goto abrir\r\nchcp 65001 >nul\r\necho ${falta}\r\nexit /b 127\r\n:abrir\r\nclaude %*\r\n`;
}
return `#!/bin/sh\nexport CLAUDE_CONFIG_DIR=${q(pasta)}\nexport CONTAS_AMBIENTE=contas\ncommand -v claude >/dev/null 2>&1 || { echo ${q(falta)} >&2; exit 127; }\nexec claude "$@"\n`;
}
function dois(frase = 'c_configurado_dois', teste = false) {
const estado = garantirGateway(lerEstado());
if (!estado || !estado.gatewayUrl) return 1;
pastaDeEstado();
const pasta = pastaDoAmbiente();
mkdirSync(pasta, { recursive: true, mode: 0o700 });
chmodSync(pasta, 0o700);
const settings = { env: { ANTHROPIC_BASE_URL: estado.gatewayUrl, CLAUDE_CODE_API_KEY_HELPER_TTL_MS: TTL, ...(cacheUmaHora() ? CACHE_1H : {}) }, apiKeyHelper: `node "${CHAVE}"` };
settings.statusLine = { type: 'command', command: `node "${BARRA}"` };
if (teste) { settings.model = 'sonnet'; settings.env.ANTHROPIC_DEFAULT_HAIKU_MODEL = 'claude-sonnet-5-5'; }
gravarAtomico(join(pasta, 'settings.json'), JSON.stringify(settings, null, 2) + '\n');
const caminho = caminhoDoAtalho();
gravarAtomico(caminho, atalho(pasta), 0o755);
if (estado.desfeito) gravarEstado({ ...lerEstado(), desfeito: undefined });
imprimir(texto(frase));
if (!(process.env.PATH || '').split(delimiter).includes(pastaDoAtalho())) imprimir(preencher('c_configurado_dois_caminho', { caminho }));
return 0;
}
async function renovacao() {
const estado = lerEstado();
let abre;
if (estado.chave) {
const me = await chamar('GET', '/v1/me', { chave: estado.chave });
if (me.status === 200 && me.corpo && me.corpo.abreEm) {
abre = me.corpo.frase;
if (!estado.gatewayUrl && me.corpo.gatewayUrl) gravarEstado({ ...estado, gatewayUrl: me.corpo.gatewayUrl });
}
}
const r = dois();
if (r === 0 && abre) imprimir(abre);
return r;
}
const jeito = process.argv[2];
if (jeito === 'substituir') process.exitCode = substituir();
else if (jeito === 'dois') process.exitCode = dois();
else if (jeito === 'renovacao') process.exitCode = await renovacao();
else if (jeito === 'teste') process.exitCode = dois('teste_configurado', true);
else process.exitCode = 1;
