#!/bin/sh
# Instala o assinar e abre a assinatura no Terminal. Uso: curl -fsSL https://raw.githubusercontent.com/pegasusrelay/assinar/main/instalar.sh | sh
set -e
BASE="$HOME/.local/share/assinar"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$BASE"
echo "Preparando o computador. Pode levar um minuto..."
caminho() { for rc in "$HOME/.zshrc" "$HOME/.bash_profile"; do grep -qsF "$1" "$rc" || echo "export PATH=\"$1:\$PATH\"" >> "$rc"; done; NOVA_JANELA=1; }
if command -v node >/dev/null 2>&1 && node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 18 ? 0 : 1)' 2>/dev/null; then
  NODE="$(command -v node)"
else
  if [ ! -x "$BASE/node/bin/node" ]; then
    case "$(uname -s)-$(uname -m)" in
      Darwin-arm64) ALVO=darwin-arm64 ;; Darwin-x86_64) ALVO=darwin-x64 ;; Linux-x86_64) ALVO=linux-x64 ;; Linux-aarch64) ALVO=linux-arm64 ;;
      *) echo "Este computador não é compatível."; exit 1 ;;
    esac
    curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt -o "$TMP/somas"
    ARQ="$(awk -v a="$ALVO" '$2 ~ ("^node-v[0-9.]+-" a "\\.tar\\.gz$") { print $2; exit }' "$TMP/somas")"
    curl -fsSL "https://nodejs.org/dist/latest-v22.x/$ARQ" -o "$TMP/$ARQ"
    SOMA="$(awk -v a="$ARQ" '$2 == a { print $1 }' "$TMP/somas")"
    CONTA="$( (shasum -a 256 "$TMP/$ARQ" 2>/dev/null || sha256sum "$TMP/$ARQ") | awk '{ print $1 }')"
    [ "$SOMA" = "$CONTA" ] || { echo "O download do Node veio corrompido. Cole a linha de novo."; exit 1; }
    tar -xzf "$TMP/$ARQ" -C "$TMP"
    rm -rf "$BASE/node"; mv "$TMP/${ARQ%.tar.gz}" "$BASE/node"
  fi
  NODE="$BASE/node/bin/node"
  export PATH="$BASE/node/bin:$PATH"
  caminho "$BASE/node/bin"
fi
curl -fsSL https://codeload.github.com/pegasusrelay/assinar/tar.gz/refs/heads/main | tar -xz -C "$TMP"
rm -rf "$BASE/pacote"; mv "$TMP/assinar-main" "$BASE/pacote"
CLAUDE="$(command -v claude || true)"
if [ -z "$CLAUDE" ]; then
  if [ ! -x "$HOME/.local/bin/claude" ]; then curl -fsSL https://claude.ai/install.sh | bash >/dev/null; fi
  CLAUDE="$HOME/.local/bin/claude"
fi
case ":$PATH:" in *":$HOME/.local/bin:"*) ;; *) export PATH="$HOME/.local/bin:$PATH"; caminho "$HOME/.local/bin" ;; esac
if { [ "$(uname -s)" != Darwin ] || xcode-select -p >/dev/null 2>&1; } && command -v git >/dev/null 2>&1; then
  { "$CLAUDE" plugin marketplace add pegasusrelay/assinar || "$CLAUDE" plugin marketplace update assinar; "$CLAUDE" plugin install assinar@assinar; "$CLAUDE" plugin update assinar@assinar; } >/dev/null 2>&1 || true
fi
CONTAS_JANELA_NOVA="${NOVA_JANELA:-0}" "$NODE" "$BASE/pacote/assinar/scripts/cliente/entrada.mjs" </dev/tty
