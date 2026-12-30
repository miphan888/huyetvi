@echo off
rem  Huyet Vi - offline Vietnamese acupoint dictionary (no server, no network)
setlocal
set "APP=%~dp0index.html"
set "URL=file:///%APP:\=/%"
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if exist "%CHROME%" (
  start "" "%CHROME%" --app="%URL%" --window-size=1480,960 --window-position=60,40
) else (
  start "" "%URL%"
)
endlocal
