import { randomBytes } from 'node:crypto';
import { chmodSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
const ID = /^[0-9a-f]{32}$/;
const VERSAO = JSON.parse(readFileSync(new URL('../.claude-plugin/plugin.json', import.meta.url), 'utf8')).version;
const arquivo = () => join(process.env.CONTAS_HOME || join(homedir(), '.config', 'claudeacc'), 'instalacao');
export function instalacao(criar = true) {
const arq = arquivo();
try {
const st = lstatSync(arq);
if (!st.isFile() || (typeof process.getuid === 'function' && st.uid !== process.getuid())) return undefined;
const id = readFileSync(arq, 'utf8').trim();
if (ID.test(id)) {
if ((st.mode & 0o077) !== 0) chmodSync(arq, 0o600);
return id;
}
if (!criar) return undefined;
} catch (e) {
if (e.code !== 'ENOENT' || !criar) return undefined;
}
const id = randomBytes(16).toString('hex');
try {
mkdirSync(join(arq, '..'), { recursive: true, mode: 0o700 });
const tmp = arq + '.tmp';
rmSync(tmp, { force: true });
writeFileSync(tmp, id + '\n', { mode: 0o600, flag: 'wx' });
renameSync(tmp, arq);
return id;
} catch {
return undefined;
}
}
export function cabecalhos(comChave = true) {
const id = instalacao(comChave);
return { 'x-versao': VERSAO, 'x-recursos': 'bateria,pix', ...(id ? { 'x-instalacao': id } : {}) };
}
