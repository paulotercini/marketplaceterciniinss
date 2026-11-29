# CRM Tercini — handler do protocolo crmpasta:
# Recebe "crmpasta:Nome%20do%20Cliente", resolve para a pasta base configurada
# no instalador e abre no Windows Explorer (Processos\<letra>\<Nome> #<CPF>; sem achar, a pasta da letra).
param([string]$Url)

try {
    $nome = [uri]::UnescapeDataString(($Url -replace '^crmpasta:', '')).TrimEnd('/').Trim()
    if (-not $nome) { exit }
    # F862 · "Nome #CPF": o CPF acha a pasta do escritorio (Processos\<letra>\<Nome> #<CPF>)
    $cpf = ''
    if ($nome -match '#(\d{11})\s*$') { $cpf = $Matches[1]; $nome = ($nome -replace '#\d{11}\s*$', '').Trim() }
    # nome de pasta seguro (Windows nao aceita  \ / : * ? " < > | )
    $nome = ($nome -replace '[\\/:*?"<>|]', ' ').Trim()
    $base = (Get-ItemProperty -Path 'HKCU:\Software\CRMTercini' -ErrorAction Stop).PastaBase
    $letra = $nome.Substring(0, 1).ToUpper()
    $raiz = Join-Path $base $letra
    if (-not (Test-Path $raiz)) { $raiz = $base }
    $achada = $null
    foreach ($onde in @($raiz, $base)) {
        if ($achada) { break }
        $dirs = Get-ChildItem -LiteralPath $onde -Directory -ErrorAction SilentlyContinue
        if ($cpf) { $achada = $dirs | Where-Object { $_.Name -match ('#\s*' + $cpf) } | Select-Object -First 1 }
        if (-not $achada) { $achada = $dirs | Where-Object { $_.Name -like ($nome + '*') } | Select-Object -First 1 }
    }
    # sem pasta achada: abre a pasta da letra, para nao criar pasta duplicada com nome diferente
    $pasta = if ($achada) { $achada.FullName } else { $raiz }
    Start-Process explorer.exe -ArgumentList "`"$pasta`""
} catch {
    [System.Windows.Forms.MessageBox] | Out-Null
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.MessageBox]::Show(
        "Nao consegui abrir a pasta. Rode o instalar-atalho.bat de novo.`n$($_.Exception.Message)",
        "CRM Tercini")
}
