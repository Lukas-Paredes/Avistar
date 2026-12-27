# TEMPORAL: canto de ejemplo (dos aves) en el Android simulado y capturas de la respuesta.
set -x
mkdir -p capturas
adb install app/android/app/build/outputs/apk/release/app-release.apk
foto() { adb exec-out screencap -p > capturas/$1.png; adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml | python3 -c "import re,sys;print('$1','=>',re.findall(r' text=\"([^\"]+)\"',sys.stdin.read()))" >> capturas/resultado.txt; }
adb shell pm grant cl.avistar.app android.permission.RECORD_AUDIO
adb shell cmd locale set-app-locales cl.avistar.app --user 0 --locales es-CL
adb shell settings put global hide_error_dialogs 1; sleep 15
adb shell cmd connectivity airplane-mode enable; sleep 4; adb logcat -c
adb shell am start -W -a android.intent.action.VIEW -d "avistar://escuchar?ejemplo=1" cl.avistar.app
sleep 25
for k in 1 2 3 4 5 6 7 8; do
  adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > /tmp/u.xml
  if grep -q "responding" /tmp/u.xml; then adb shell input tap 400 1358; sleep 2; continue; fi
  if grep -q "Toca para comenzar" /tmp/u.xml; then adb shell input tap 540 1200; elif grep -q "Elegir un audio" /tmp/u.xml; then break; fi; sleep 6
done
sleep 15; foto e1-ejemplo
adb shell input swipe 500 1500 500 500; sleep 2; foto e2-abajo
adb shell input swipe 500 1500 500 500; sleep 2; foto e3-abajo
adb shell input tap 540 1975; sleep 6; adb exec-out screencap -p > capturas/o1-oyendo.png; adb shell input tap 540 1975; sleep 5; foto o2-fin
adb logcat -d | grep -iE "ReactNativeJS|AndroidRuntime|FATAL|canto|onnx" | tail -100 > capturas/registro.txt
cat capturas/resultado.txt; true
