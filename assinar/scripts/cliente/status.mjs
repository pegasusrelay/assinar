#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { caminhoCopia, caminhoDoAtalho, chamar, fraseDaFalha, gravarEstado, imprimir, lerEstado, substituido, texto } from './lib.mjs';
const rodar = (script, args, stdio) => {
try { execFileSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), ...args], { env: process.env, stdio }); } catch { }
};
function acertar(me, estado, forcar) {
const jeito = me.jeito ?? estado.jeito ?? 'dois';
const sub = substituido(), atalho = existsSync(caminhoDoAtalho());
if (jeito === 'substituir' ? sub : atalho && !sub) return;
const desfeitoAntigo = (estado.abriu || estado.barraEm || estado.avisoEm) && !estado.gatewayUrl && !estado.configHash && !existsSync(caminhoCopia()) && !atalho;
if ((estado.desfeito || desfeitoAntigo) && !forcar) { imprimir(texto('cl_opcao_configurar')); return; }
if (sub || atalho || existsSync(caminhoCopia())) rodar('./desfazer.mjs', ['--troca'], 'ignore');
gravarEstado({ ...lerEstado(), jeito, renovaEm: me.renovaEm ?? undefined });
rodar('./configurar.mjs', [jeito], 'inherit');
}
async function principal() {
const estado = lerEstado();
const { chave } = estado;
if (!chave) { imprimir(fraseDaFalha({ corpo: null })); return 1; }
const me = await chamar('GET', '/v1/me', { chave });
const ped = await chamar('GET', '/v1/pedidos', { chave });
if (me.status === 200 && me.corpo) for (const f of me.corpo.frases ?? []) imprimir(f); else imprimir(fraseDaFalha(me));
if (ped.status === 200 && ped.corpo) for (const f of ped.corpo.frases ?? []) imprimir(f);
const pago = ped.status === 200 && ped.corpo && ped.corpo.plano && ['ativo', 'agendado'].includes(ped.corpo.plano.estado);
if (me.status === 200 && me.corpo && pago) acertar(me.corpo, estado, process.argv.includes('--configurar'));
return me.status === 200 || ped.status === 200 ? 0 : 1;
}
process.exitCode = await principal();
