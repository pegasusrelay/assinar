---
description: Abrir o painel da assinatura no navegador. Use quando a pessoa escrever "painel" ou pedir o link do painel. Gera um link de entrada que vale uma vez.
argument-hint: ""
allowed-tools: Bash(node:*)
---

Rode pela ferramenta Bash, sem mudar nada no comando:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/painel.mjs"`

Regras para você (o modelo):

1. Mostre a saída EXATAMENTE como veio, linha por linha, sem resumir, sem traduzir e sem acrescentar nada. O link é da pessoa: mostre-o inteiro, como veio, e não o abra.
2. Se a pessoa pedir outro link (o anterior venceu ou já foi usado), rode o mesmo comando de novo. Se ela pedir de novo o link que o site manda ao e-mail (o mesmo que chegou quando ela confirmou o e-mail), rode o mesmo comando com `--acesso` no fim e mostre a saída como veio.
3. NUNCA peça no chat credencial de acesso, token nem chave. Uma linha `PROXIMO:` é protocolo: não a mostre. Se ela pedir o e-mail, pergunte o e-mail e rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/conta.mjs"` com o que vem depois de `PROXIMO:`, trocando `<email>` pelo e-mail, entre aspas; depois peça o código de 6 números que chegou no e-mail e rode a linha `PROXIMO: conta confirmar ...` com ele.
4. Se o comando der erro, mostre só a saída dele, como veio.
