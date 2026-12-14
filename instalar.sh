#!/bin/sh
# Instala o assinar e abre a assinatura no Terminal. Uso: curl -fsSL https://raw.githubusercontent.com/pegasusrelay/assinar/main/instalar.sh | sh
set -e
if ! command -v node >/dev/null 2>&1 || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 18 ? 0 : 1)'; then
  echo "Falta o Node 18 ou mais novo. Instale pelo site nodejs.org (o botão LTS) e cole a linha de novo."
  exit 1
fi
if ! git --version >/dev/null 2>&1; then
  echo "Falta o git. Aceite a instalação das ferramentas que o Mac abriu na tela (ou digite xcode-select --install) e cole a linha de novo."
  exit 1
fi
CLAUDE="$(command -v claude || true)"
if [ -z "$CLAUDE" ]; then
  if [ ! -x "$HOME/.local/bin/claude" ]; then curl -fsSL https://claude.ai/install.sh | bash; fi
  CLAUDE="$HOME/.local/bin/claude"
  case ":$PATH:" in *":$HOME/.local/bin:"*) ;; *) NOVA_JANELA=1; grep -qs '.local/bin' "$HOME/.zshrc" || echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.zshrc" ;; esac
fi
"$CLAUDE" plugin marketplace add pegasusrelay/assinar >/dev/null 2>&1 || "$CLAUDE" plugin marketplace update assinar >/dev/null
"$CLAUDE" plugin install assinar@assinar >/dev/null
"$CLAUDE" plugin update assinar@assinar >/dev/null 2>&1 || true
PASTA="$(node -e 'const o = require("os"), p = require("path"); const d = process.env.CLAUDE_CONFIG_DIR || p.join(o.homedir(), ".claude"); process.stdout.write(require(p.join(d, "plugins", "installed_plugins.json")).plugins["assinar@assinar"][0].installPath)')"
node "$PASTA/scripts/cliente/entrada.mjs" </dev/tty
if [ -n "${NOVA_JANELA:-}" ]; then echo "Antes de digitar claude, abra uma janela nova do Terminal."; fi
