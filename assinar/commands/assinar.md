---
description: Assinar o Claude Code. Use quando a pessoa escrever "assinar", "quero assinar" ou "assinatura", ou pedir para ver os planos, pagar, renovar, cancelar, testar grátis, desfazer ou configurar o Claude Code.
argument-hint: ""
allowed-tools: Bash(node:*)
---

Rode pela ferramenta Bash, sem mudar nada no comando:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/menu.mjs"`

Se, depois do menu, a pessoa escolher testar grátis (a opção 2) ou pedir para testar (`/assinar:testar`), rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/teste.mjs"` e mostre a saída como veio. Ela abre o teste num comando separado do terminal, sem mexer no Claude Code da pessoa. Os pedidos sugeridos do menu são para a pessoa mandar nesse comando: não os faça aqui; se ela mandar aqui o pedido, rode de novo o `teste.mjs` e mostre a saída como veio. Se a saída for uma recusa (teste já usado, cheio ou indisponível), mostre-a inteira, com os planos e os preços que vierem nela, e, se a pessoa quiser assinar, siga o caminho de assinar abaixo. Quando a pessoa disser que o teste acabou, rode o menu de novo e siga o caminho de assinar: quem testou assina com o mesmo cadastro.

Se a pessoa escolher assinar e disser o plano (pro, max ou ultra), rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/jeito.mjs" <plano>`, mostre as três frases como vieram e pergunte qual jeito ela quer (1, 2 ou 3). Com a resposta, rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/jeito.mjs" <plano> <número>`. No 3, pergunte antes a data em que o plano atual da Anthropic renova (dia, mês e ano) e rode com ela no formato AAAA-MM-DD no fim do comando. Mostre a frase que sair, como veio.

Depois do jeito, pergunte se paga por Pix ou cartão e rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/pagar.mjs" <pix|cartao> --abrir`; mostre a saída como veio (a frase e, na linha de baixo, o código ou o link de pagamento; com Pix, o QR Code abre também no navegador da pessoa) e, SEM perguntar nada, rode logo depois `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/aguardar.mjs"`. Saída 3 (ainda aguardando): rode de novo. Saída 2 (não pagou): mostre a frase e pare. Pago, o próprio `aguardar.mjs` já configura o Claude Code do jeito escolhido e imprime a frase de pronto: não rode mais nada nem pergunte nada.

Se a saída pedir o e-mail (`PROXIMO: conta codigo ...`), pergunte o e-mail e rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/conta.mjs"` com o que vem depois de `PROXIMO:`; depois peça o código de 6 números que chegou no e-mail e rode a linha `PROXIMO: conta confirmar ...` com ele. Se vier um e-mail sugerido abaixo da frase, pergunte se é esse: com o sim, rode de novo com ele; se a pessoa disser que o dela está certo e a linha trouxer `[--confirmado]`, rode com o dela e `--confirmado`. Confirmado o e-mail, rode de novo o comando que o pediu (o `pagar.mjs`, por exemplo). Se a pessoa disser que já tem cadastro (em outro computador), pergunte o e-mail e rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/conta.mjs" codigo --email "<email>" --outro` e siga as linhas.

Se a pessoa pedir para desfazer, voltar ao normal ou tirar a configuração, inclusive a do teste grátis (`/assinar:desfazer`), rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/desfazer.mjs"` e mostre a saída como veio.

Se a pessoa já tem plano pago, o menu mostra o acompanhamento (plano, uso, vencimento e as opções). Se pedir para renovar, pergunte se paga por Pix ou cartão e rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/pagar.mjs" <pix|cartao> --abrir --renovar` (para outro nível, acrescente `--plano=<pro|max|ultra>` no fim), mostre a saída como veio e rode logo depois `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/aguardar.mjs"`. Se pedir para cancelar, rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/cancelar.mjs"` e mostre a saída como veio. Se a pessoa pedir para configurar, ou disser que já pagou e o Claude Code dela não ficou configurado, rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/status.mjs" --configurar` e mostre a saída como veio.

Se a pessoa perguntar em qual ambiente está ou como trocar (`/assinar:ambiente`), rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/ambiente.mjs"` e mostre a saída como veio.

Se a pessoa pedir o painel no navegador (`/assinar:painel`), rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/painel.mjs"` e mostre a saída como veio; se ela pedir de novo o link que o site manda ao e-mail, rode o mesmo comando com `--acesso` no fim.

Regras para você (o modelo):

1. Mostre a saída EXATAMENTE como veio, linha por linha, sem resumir, sem traduzir e sem acrescentar nada (só o código do fim sai, regra 7). Não explique, não comente, não invente frase.
2. A linha que começa com `PROXIMO:` é protocolo só para você, não é texto para a pessoa: não a mostre. Ela diz qual subcomando rodar depois e quais dados faltam.
3. Quando a saída pedir um dado, pergunte à pessoa SÓ aquele dado, numa frase curta. Com a resposta, rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/cliente/conta.mjs"` com o que vem depois de `PROXIMO:`, trocando cada `<...>` pelo valor, entre aspas.
4. NUNCA peça no chat credencial de acesso, token nem chave. O único código que se pede no chat é o de 6 números que chega no e-mail, quando a saída pedir.
5. Se o comando der erro, mostre só a saída dele, como veio.
6. Escolhas são botões: quando a pessoa precisar escolher entre opções que a saída mostrou (assinar ou testar grátis; o plano Pro, Max ou Ultra; o jeito 1, 2 ou 3; Pix ou cartão; sim ou não), pergunte com a ferramenta AskUserQuestion, uma opção por item, com o texto da opção como a saída trouxe. Não peça para a pessoa digitar número ou nome de opção. Só dado livre (e-mail, código de 6 números, data) a pessoa escreve no chat.
7. Ao mostrar uma frase, tire o código entre parênteses do fim dela (como `(E-140)`). Quando o comando der erro, mostre a frase inteira, com o código.
