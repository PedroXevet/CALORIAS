@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale o Node.js 24 LTS: https://nodejs.org & goto fim)
node -e "process.exit(+process.versions.node.split('.')[0]>=24?0:1)" || (echo Seu Node e antigo. Instale o Node.js 24 LTS. & goto fim)
if not defined ANDROID_HOME set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not exist "%ANDROID_HOME%" (echo Instale o Android Studio e abra uma vez: https://developer.android.com/studio & goto fim)
if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"
call npm install || goto erro
call npm run build || goto erro
call npx cap sync android || goto erro
cd android
call gradlew.bat assembleDebug || goto erro
cd ..
copy /y "android\app\build\outputs\apk\debug\app-debug.apk" "Balanca.apk" >nul || goto erro
echo.
echo PRONTO! O arquivo Balanca.apk esta nesta pasta. Passe para o celular e instale.
goto fim
:erro
echo.
echo Deu erro. Copie as ultimas linhas vermelhas e mande para o Claude.
:fim
pause
