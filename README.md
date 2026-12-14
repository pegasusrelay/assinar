# assinar

Precisa do Node 18 ou mais novo (o comando `node`) e do git.

**Copie o texto abaixo e cole no chat do Claude Code.** O Claude instala o pacote; você só aprova os comandos que ele pedir.

```
Instale o plugin assinar para mim:

1. Rode `claude plugin marketplace add pegasusrelay/assinar`
2. Rode `claude plugin install assinar@assinar`

Se o comando `claude` não existir, use o caminho em `$CLAUDE_CODE_EXECPATH` no lugar dele. Se faltar o Node.js (o comando `node`) ou o git, instale antes (no Windows: `winget install OpenJS.NodeJS.LTS` e `winget install Git.Git`) e me diga para fechar e abrir o Claude Code de novo.

Quando terminar, me diga só para digitar `/reload-plugins` e depois escrever `assinar`.
```

Quando ele avisar que está pronto, digite `/reload-plugins` e depois escreva:

```
assinar
```

**Prefere o terminal?** (Mac: Terminal; Windows: PowerShell), uma linha só:

```
claude plugin install assinar --marketplace pegasusrelay/assinar
```

**Ainda não tem o Claude Code com plano pago?** Cole uma linha só. Ela instala o que falta e faz a assinatura ali mesmo.

No Mac, no Terminal:

```
curl -fsSL https://raw.githubusercontent.com/pegasusrelay/assinar/main/instalar.sh | sh
```

No Windows, no PowerShell:

```
powershell -ExecutionPolicy Bypass -c "irm https://raw.githubusercontent.com/pegasusrelay/assinar/main/instalar.ps1 | iex"
```
