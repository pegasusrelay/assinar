# Instala o assinar e abre a assinatura. Uso (PowerShell): powershell -ExecutionPolicy Bypass -c "irm https://raw.githubusercontent.com/pegasusrelay/assinar/main/instalar.ps1 | iex"
& {
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$base = Join-Path $env:LOCALAPPDATA 'assinar'
$tmp = Join-Path $env:TEMP ('assinar-' + [guid]::NewGuid())
New-Item -ItemType Directory -Force -Path $base, $tmp | Out-Null
Write-Host 'Preparando o computador. Pode levar um minuto...'
function Caminho($dir) {
  $u = [Environment]::GetEnvironmentVariable('Path', 'User')
  if (-not (($u -split ';') -contains $dir)) { [Environment]::SetEnvironmentVariable('Path', (@($dir) + @($u -split ';' | Where-Object { $_ })) -join ';', 'User') }
  if (-not (($env:Path -split ';') -contains $dir)) { $env:Path = $dir + ';' + $env:Path }
}
function Extrair($zip, $destino) { if (Get-Command tar.exe -ErrorAction SilentlyContinue) { tar.exe -xf $zip -C $destino } else { Expand-Archive $zip -DestinationPath $destino -Force } }
try {
  $node = $null
  if (Get-Command node -ErrorAction SilentlyContinue) { if ([int](node -e "process.stdout.write(process.versions.node.split('.')[0])") -ge 18) { $node = (Get-Command node).Source } }
  if (-not $node) {
    $dir = Join-Path $base 'node'
    if (-not (Test-Path (Join-Path $dir 'node.exe'))) {
      $alvo = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'win-arm64' } elseif ([Environment]::Is64BitOperatingSystem) { 'win-x64' } else { 'win-x86' }
      $somas = (Invoke-WebRequest -UseBasicParsing 'https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt').Content -split "`n"
      $linha = $somas | Where-Object { $_ -match (' node-v[0-9.]+-' + $alvo + '\.zip$') } | Select-Object -First 1
      $soma, $nome = $linha.Trim() -split '\s+'
      $zip = Join-Path $tmp $nome
      Invoke-WebRequest -UseBasicParsing ('https://nodejs.org/dist/latest-v22.x/' + $nome) -OutFile $zip
      $conta = [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash([IO.File]::ReadAllBytes($zip))) -replace '-', ''
      if ($conta -ne $soma) { throw 'O download do Node veio corrompido. Cole a linha de novo.' }
      Extrair $zip $tmp
      if (Test-Path $dir) { Remove-Item $dir -Recurse -Force }
      Move-Item (Join-Path $tmp ($nome -replace '\.zip$', '')) $dir
    }
    Caminho $dir
    $node = Join-Path $dir 'node.exe'
  }
  $zip = Join-Path $tmp 'pacote.zip'
  Invoke-WebRequest -UseBasicParsing 'https://codeload.github.com/pegasusrelay/assinar/zip/refs/heads/main' -OutFile $zip
  Extrair $zip $tmp
  $pacote = Join-Path $base 'pacote'
  if (Test-Path $pacote) { Remove-Item $pacote -Recurse -Force }
  Move-Item (Join-Path $tmp 'assinar-main') $pacote
  $bin = Join-Path $env:USERPROFILE '.local\bin'
  if (-not (Get-Command claude -ErrorAction SilentlyContinue) -and -not (Test-Path (Join-Path $bin 'claude.exe'))) {
    powershell -NoProfile -ExecutionPolicy Bypass -Command 'irm https://claude.ai/install.ps1 | iex' | Out-Null
  }
  Caminho $bin
  if (Get-Command git -ErrorAction SilentlyContinue) {
    cmd /c 'claude plugin marketplace add pegasusrelay/assinar >nul 2>&1 || claude plugin marketplace update assinar >nul 2>&1'
    cmd /c 'claude plugin install assinar@assinar >nul 2>&1 & claude plugin update assinar@assinar >nul 2>&1'
  }
  & $node (Join-Path $pacote 'assinar\scripts\cliente\entrada.mjs')
} catch {
  Write-Host $_.Exception.Message -ForegroundColor Red
} finally {
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
}
