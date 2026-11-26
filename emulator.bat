@echo off
setlocal EnableDelayedExpansion

rem Builds a debug APK (version number unchanged), starts an Android emulator if none is running,
rem installs the app over the existing one (reading data is kept) and opens it.
rem
rem   emulator.bat                  first AVD from "emulator -list-avds" (or MINS_AVD)
rem   emulator.bat Pixel_7          a named AVD
rem   emulator.bat --no-build       reinstall the last debug APK without building
rem   emulator.bat --restart        close the running emulator and start it again (cold boot)
rem   emulator.bat --gpu angle      graphics mode: host (default), angle, software or auto
rem
rem Graphics: "host" uses the graphics card without Vulkan, which avoids the black screen and blank PDF
rem pages seen with AMD drivers. If it still draws badly, try --restart --gpu angle.
rem
rem Needs Node.js, JDK 21 and the Android SDK with an emulator image (doc\ANDROID.md).

cd /d "%~dp0"

rem The emulator's network daemon (netsim) keeps a lock file in TEMP. Some programs point TEMP at a
rem folder that does not exist (for example ESTsoft\CreatorTemp), and netsim then fails to start, so this script (and the
rem emulator) use the standard Windows temp folder. This only changes this window.
set "TEMP=%LOCALAPPDATA%\Temp"
set "TMP=%LOCALAPPDATA%\Temp"
if not exist "%TEMP%\" mkdir "%TEMP%"


set "AVD=%MINS_AVD%"
set "BUILD=1"
set "RESTART=0"
set "GPU=%MINS_EMULATOR_GPU%"
if not defined GPU set "GPU=host"
:parse_args
if "%~1"=="" goto args_done
if /i "%~1"=="--no-build" (set "BUILD=0" & shift & goto parse_args)
if /i "%~1"=="--restart" (set "RESTART=1" & shift & goto parse_args)
if /i "%~1"=="--gpu" (set "GPU=%~2" & shift & shift & goto parse_args)
set "AVD=%~1"
shift
goto parse_args
:args_done
set "GPU_ARGS="
if /i "%GPU%"=="host" set "GPU_ARGS=-gpu host -feature -Vulkan"
if /i "%GPU%"=="angle" set "GPU_ARGS=-gpu angle_indirect -feature -Vulkan"
if /i "%GPU%"=="software" set "GPU_ARGS=-gpu swiftshader_indirect"
if /i "%GPU%"=="auto" set "GPU_ARGS=-gpu auto"
if not defined GPU_ARGS (
  echo Unknown graphics mode "%GPU%". Use host, angle, software or auto.
  exit /b 1
)

rem --- Android SDK -----------------------------------------------------------
set "SDK=%ANDROID_HOME%"
if not defined SDK set "SDK=%ANDROID_SDK_ROOT%"
if not defined SDK set "SDK=%LOCALAPPDATA%\Android\Sdk"
set "ADB=%SDK%\platform-tools\adb.exe"
set "EMULATOR=%SDK%\emulator\emulator.exe"
if not exist "%ADB%" (
  echo adb.exe was not found in "%SDK%\platform-tools". Set ANDROID_HOME or install the Android SDK.
  exit /b 1
)
if not exist "%EMULATOR%" (
  echo emulator.exe was not found in "%SDK%\emulator". Install "Android Emulator" in the Android Studio SDK Manager.
  exit /b 1
)

rem --- Build the debug APK ---------------------------------------------------
set "APK=android\app\build\outputs\apk\debug\app-debug.apk"
if "%BUILD%"=="0" goto build_done
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo npm.cmd was not found. Please install Node.js 22 or newer.
  exit /b 1
)
if not exist "node_modules\.bin\esbuild.cmd" goto install_dependencies
if not exist "node_modules\.bin\cap.cmd" goto install_dependencies
if not exist "node_modules\docx-preview" goto install_dependencies
goto build_app
:install_dependencies
echo Installing dependencies...
call npm.cmd ci
if errorlevel 1 exit /b 1
:build_app
echo.
echo [1/4] Building the web files and copying them into the Android project...
call npm.cmd run android:sync
if errorlevel 1 exit /b 1
echo.
echo [2/4] Building the debug APK (the version number does not change)...
node scripts\build-android.js assembleDebug
if errorlevel 1 exit /b 1
:build_done
if not exist "%APK%" (
  echo %APK% was not found. Run emulator.bat without --no-build first.
  exit /b 1
)

rem --- Start the emulator when none is running --------------------------------
echo.
echo [3/4] Looking for a running emulator...
"%ADB%" start-server >nul 2>nul
call :find_emulator
if defined SERIAL if "%RESTART%"=="1" (
  echo Closing the running emulator !SERIAL!...
  "%ADB%" -s !SERIAL! emu kill >nul 2>nul
  set /a CLOSED=0
  goto wait_closed
)
if defined SERIAL goto emulator_ready
goto start_emulator

:wait_closed
timeout /t 2 /nobreak >nul
set /a CLOSED+=2
call :find_emulator
if not defined SERIAL goto start_emulator
if !CLOSED! geq 60 (
  echo The emulator did not close. Close its window and run this again.
  exit /b 1
)
goto wait_closed

:start_emulator

if not defined AVD (
  for /f "delims=" %%a in ('call "%EMULATOR%" -list-avds 2^>nul') do if not defined AVD set "AVD=%%a"
)
if not defined AVD (
  echo No Android Virtual Device was found. Create one in Android Studio: Device Manager - Create Virtual Device.
  exit /b 1
)
echo Starting emulator "%AVD%" with graphics "%GPU%" ^(a cold start can take a few minutes^)...
rem -no-snapshot-load: always a cold boot, so a saved state from another graphics mode is not reused.
start "Android Emulator %AVD%" "%EMULATOR%" -avd "%AVD%" %GPU_ARGS% -no-snapshot-load -no-snapshot-save -no-boot-anim

set /a WAITED=0
:wait_device
timeout /t 3 /nobreak >nul
set /a WAITED+=3
call :find_emulator
if defined SERIAL goto wait_boot
if !WAITED! geq 400 goto boot_timeout
goto wait_device

:wait_boot
set "BOOTED="
for /f "delims=" %%b in ('call "%ADB%" -s !SERIAL! shell getprop sys.boot_completed 2^>nul') do set "BOOTED=%%b"
if "!BOOTED:~0,1!"=="1" goto emulator_ready
timeout /t 3 /nobreak >nul
set /a WAITED+=3
if !WAITED! geq 400 goto boot_timeout
goto wait_boot

:boot_timeout
echo The emulator did not finish starting within 400 seconds. Run emulator.bat --no-build again once it is up.
exit /b 1

:emulator_ready
echo Emulator: !SERIAL!

rem --- Install and open -----------------------------------------------------
echo.
echo [4/4] Installing and opening Modu Reader...
"%ADB%" -s !SERIAL! install -r -t "%APK%" > "%TEMP%\modu-reader-install.txt" 2>&1
set "INSTALL_RESULT=%errorlevel%"
type "%TEMP%\modu-reader-install.txt"
findstr /c:"INSTALL_FAILED_UPDATE_INCOMPATIBLE" "%TEMP%\modu-reader-install.txt" >nul
if not errorlevel 1 (
  echo.
  echo The app on the emulator was signed with another key ^(for example a Play or release build^).
  choice /c YN /m "Remove that app from the EMULATOR (its reading records there are lost) and install this build"
  if errorlevel 2 (
    echo Nothing was removed.
    exit /b 1
  )
  "%ADB%" -s !SERIAL! uninstall com.minsapps.reader
  "%ADB%" -s !SERIAL! install -r -t "%APK%" > "%TEMP%\modu-reader-install.txt" 2>&1
  set "INSTALL_RESULT=!errorlevel!"
  type "%TEMP%\modu-reader-install.txt"
)
if not "%INSTALL_RESULT%"=="0" (
  echo adb install failed. On PCs where adb transfers are blocked, try:
  echo   python scripts\install_app_adb.py --tcp --apk "%APK%"
  exit /b 1
)
"%ADB%" -s !SERIAL! shell am start -n com.minsapps.reader/.MainActivity
if errorlevel 1 exit /b 1
echo.
echo Modu Reader is open on the emulator. To push a test file onto it:
echo   "%ADB%" -s !SERIAL! push "your file.pdf" /sdcard/Download/
exit /b 0

rem Sets SERIAL to the first running emulator listed by adb, if any. ("call" keeps cmd from
rem stripping the quotes around a path that starts the for /f command.)
:find_emulator
set "SERIAL="
for /f "tokens=1,2" %%d in ('call "%ADB%" devices 2^>nul ^| findstr /b "emulator-"') do (
  if "%%e"=="device" if not defined SERIAL set "SERIAL=%%d"
)
exit /b 0
