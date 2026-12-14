---
description: Testar grátis antes de assinar, sem mexer no seu Claude Code (o teste abre por um comando separado)
argument-hint: ""
allowed-tools: Bash(node:*)
---

Rode pela ferramenta Bash, sem mudar nada no comando:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/teste.mjs"`

Regras para você (o modelo):

1. Mostre a saída EXATAMENTE como veio, linha por linha, sem resumir, sem traduzir e sem acrescentar nada. Não explique, não comente, não invente frase.
2. O teste roda no terminal, pelo comando que a saída indica, e não nesta conversa: não faça aqui o pedido que a pessoa quer testar. Se ela mandar aqui o pedido, rode de novo o mesmo comando e mostre a saída como veio (ela diz onde o teste roda).
3. Se a saída for uma recusa (o teste já foi usado, está cheio ou não está disponível), mostre-a inteira, com os planos e os preços que vierem nela: não esconda nada. Se a pessoa quiser assinar, siga o caminho de assinar do `/assinar:assinar`.
4. Para desfazer o teste (tirar o comando separado), rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/desfazer.mjs"` e mostre a saída como veio.
5. NUNCA peça no chat credencial de acesso, token, chave nem código de confirmação.
6. Se o comando der erro, mostre só a saída dele, como veio.
