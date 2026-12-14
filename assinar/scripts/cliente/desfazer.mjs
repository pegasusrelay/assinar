#!/usr/bin/env node
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { caminhoCopia, caminhoDoAtalho, caminhoSettings, chamar, gravarAtomico, gravarEstado, hashDe, imprimir, lerEstado, pastaDoAmbiente, texto } from './lib.mjs';
function restaurar(copia, estado) {
const alvo = caminhoSettings();
const atual = existsSync(alvo) ? readFileSync(alvo) : null;
if (atual && estado.configHash && hashDe(atual) === estado.configHash) {
if (copia.existia) gravarAtomico(alvo, Buffer.from(copia.conteudo, 'base64'), copia.modo);
else rmSync(alvo, { force: true });
return true;
}
if (!atual) return true;
let obj;
try { obj = JSON.parse(atual.toString('utf8')); } catch { obj = null; }
if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) { imprimir(texto('casca_servidor_fora')); return false; }
const env = obj.env && typeof obj.env === 'object' ? { ...obj.env } : {};
const ant = copia.anteriores || { env: {} };
const nossas = { ANTHROPIC_BASE_URL: estado.gatewayUrl, CLAUDE_CODE_API_KEY_HELPER_TTL_MS: '3000000', ENABLE_PROMPT_CACHING_1H: '1', CLAUDE_CODE_PROMPT_CACHE_TTL: '1h' };
for (const [k, v] of Object.entries(nossas)) {
if (env[k] !== v) continue;
if (ant.env[k] !== undefined) env[k] = ant.env[k]; else delete env[k];
}
for (const k of ['ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_API_KEY']) if (env[k] === undefined && ant.env[k] !== undefined) env[k] = ant.env[k];
if (typeof obj.apiKeyHelper === 'string' && /chave\.mjs"$/.test(obj.apiKeyHelper)) {
if (ant.apiKeyHelper !== undefined) obj.apiKeyHelper = ant.apiKeyHelper; else delete obj.apiKeyHelper;
}
if (obj.statusLine && typeof obj.statusLine.command === 'string' && /barra\.mjs"$/.test(obj.statusLine.command)) delete obj.statusLine;
if (Object.keys(env).length) obj.env = env; else delete obj.env;
gravarAtomico(alvo, JSON.stringify(obj, null, 2) + '\n', 0o600);
return true;
}
async function principal() {
const troca = process.argv.includes('--troca');
const arqCopia = caminhoCopia();
const ambiente = pastaDoAmbiente(), atalho = caminhoDoAtalho();
const estado = lerEstado();
if (!existsSync(arqCopia) && !existsSync(ambiente) && !existsSync(atalho)) {
if (troca) return 0;
if (estado.chave) gravarEstado({ ...estado, desfeito: true });
imprimir(texto('c_nada_para_desfazer'));
return 0;
}
if (existsSync(arqCopia)) {
let copia;
try { copia = JSON.parse(readFileSync(arqCopia, 'utf8')); } catch { imprimir(texto('casca_servidor_fora')); return 1; }
if (!restaurar(copia, estado)) return 1;
rmSync(arqCopia, { force: true });
}
rmSync(ambiente, { recursive: true, force: true });
rmSync(atalho, { force: true });
if (troca) { gravarEstado({ ...estado, configHash: undefined }); return 0; }
if (estado.leaseId && estado.chave) await chamar('DELETE', `/v1/leases/${encodeURIComponent(estado.leaseId)}`, { chave: estado.chave });
const { leaseId, passe, passeAte, gatewayUrl, configHash, ...resto } = estado;
void leaseId; void passe; void passeAte; void gatewayUrl; void configHash;
gravarEstado({ ...resto, desfeito: true });
imprimir(texto('c_desfeito'));
return 0;
}
process.exitCode = await principal();
