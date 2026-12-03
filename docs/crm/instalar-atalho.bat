@echo off
chcp 65001 >nul
title CRM Tercini - atalho de pastas no Explorer
rem Instalador baixado pelo proprio CRM: nao precisa do repositorio no computador.
set "DEST=%LOCALAPPDATA%\CRMTercini"
set "PS1=%DEST%\abrir-pasta.ps1"
if not exist "%DEST%" mkdir "%DEST%"
powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/paulotercini/marketplaceterciniinss/main/crm/fase2/atalho-explorer/abrir-pasta.ps1' -OutFile '%PS1%'"
if not exist "%PS1%" (echo Nao consegui baixar o atalho. Confira a internet e rode de novo. & pause & exit /b 1)
set "BASE=G:\Meu Drive\Processos"
echo.
echo  Pasta base dos clientes: %BASE%
set /p OUTRA="Enter para confirmar, ou digite outra pasta: "
if not "%OUTRA%"=="" set "BASE=%OUTRA%"
reg add "HKCU\Software\CRMTercini" /v PastaBase /d "%BASE%" /f >nul
reg add "HKCU\Software\Classes\crmpasta" /ve /d "URL:CRM Pasta do Cliente" /f >nul
reg add "HKCU\Software\Classes\crmpasta" /v "URL Protocol" /d "" /f >nul
reg add "HKCU\Software\Classes\crmpasta\shell\open\command" /ve /t REG_SZ /d "powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \"%PS1%\" \"%%1\"" /f >nul
echo.
echo  Pronto! No CRM, clique em Explorer e marque "sempre permitir" no navegador.
echo.
pause
