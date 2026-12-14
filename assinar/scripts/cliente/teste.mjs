#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { instalacao } from '../instalacao.mjs';
import { chamar, fraseDaFalha, gravarEstado, imprimir, lerEstado, texto } from './lib.mjs';
function configurar() {
try {
execFileSync(process.execPath, [fileURLToPath(new URL('./configurar.mjs', import.meta.url)), 'teste'], { env: process.env, stdio: 'inherit' });
} catch (e) { return (e && e.status) || 1; }
return 0;
}
async function principal() {
const estado = lerEstado();
if (estado.chave && estado.teste) return configurar();
if (estado.pedidoId) { imprimir(texto('teste_ja_tem_pedido')); return 1; }
const r = await chamar('POST', '/teste/v1/abrir', { corpo: { instalacao: instalacao() } });
if (r.status !== 200 || !r.corpo || typeof r.corpo.chave !== 'string') { imprimir(fraseDaFalha(r)); return 1; }
const { clienteId, plano, jeito, renovaEm, leaseId, passe, passeAte, ...resto } = estado;
void clienteId; void plano; void jeito; void renovaEm; void leaseId; void passe; void passeAte;
gravarEstado({ ...resto, chave: r.corpo.chave, teste: true });
imprimir(r.corpo.mensagem);
return configurar();
}
process.exitCode = await principal();
