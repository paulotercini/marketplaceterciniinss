@echo off
chcp 65001 >nul
title CRM Tercini - programa do Dossie (grava na pasta do cliente)
rem Instalador de um clique: nao precisa do repositorio no computador. Exige Python 3 e o Google Drive para computador.
rem Copia a extensao inteira (crm/fase2/dossie da main) para uma pasta fixa; rodar de novo atualiza.
set "EXT=%LOCALAPPDATA%\CRMTercini\dossie"
set "DEST=%EXT%\host"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $r='paulotercini/marketplaceterciniinss'; $t=(Invoke-RestMethod \"https://api.github.com/repos/$r/git/trees/main?recursive=1\").tree | Where-Object { $_.type -eq 'blob' -and $_.path -like 'crm/fase2/dossie/*' -and $_.path -notlike '*/testes/*' }; foreach($f in $t){ $d=Join-Path $env:EXT ($f.path.Substring(17) -replace '/','\'); New-Item -ItemType Directory -Force (Split-Path $d) | Out-Null; Invoke-WebRequest -UseBasicParsing \"https://raw.githubusercontent.com/$r/main/$($f.path)\" -OutFile $d }"
if not exist "%DEST%\instalar.ps1" (echo Nao consegui baixar o programa. Confira a internet e rode de novo. & pause & exit /b 1)
set "BASE=G:\Meu Drive\Processos"
echo.
echo  Pasta base dos clientes: %BASE%
set /p OUTRA="Enter para confirmar, ou digite outra pasta: "
if not "%OUTRA%"=="" set "BASE=%OUTRA%"
powershell -NoProfile -ExecutionPolicy Bypass -File "%DEST%\instalar.ps1" -Raiz "%BASE%"
echo.
echo  Extensao em: %EXT%
echo  Primeira vez: chrome://extensions ou comet://extensions, Modo do desenvolvedor, Carregar sem compactacao, essa pasta.
echo  Ja carregada dessa pasta: apenas clique no botao recarregar da extensao.
echo  O popup deve mostrar "Drive: %BASE%".
echo.
pause
