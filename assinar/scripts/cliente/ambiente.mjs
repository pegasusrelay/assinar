#!/usr/bin/env node
import { imprimir, lerEstado, preencher, servidor, substituido, texto } from './lib.mjs';
const igual = (a, b) => typeof a === 'string' && typeof b === 'string' && a.replace(/\/+$/, '') === b.replace(/\/+$/, '');
const base = process.env.ANTHROPIC_BASE_URL;
let nosso = process.env.CONTAS_AMBIENTE === 'contas';
if (!nosso && base) {
let srv; try { srv = servidor(); } catch { srv = undefined; }
nosso = igual(base, lerEstado().gatewayUrl) || igual(base, srv);
}
imprimir(preencher('c_ambiente_ativo', { estado: nosso ? 'nosso' : 'Anthropic' }));
imprimir(texto(substituido() ? 'cl_ambiente_substituir' : 'c_ambiente_trocar'));
