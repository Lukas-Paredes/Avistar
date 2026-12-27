#!/bin/bash
# TEMPORAL: instala la APK en el Android simulado, abre la autoprueba de la foto y guarda lo que muestra.
set -x
mkdir -p capturas
adb install -r app/android/app/build/outputs/apk/release/app-release.apk
adb logcat -c
abrir() { adb shell am start -a android.intent.action.VIEW -d "avistar://foto-ave?prueba=1" cl.avistar.app; }
monkey() { adb shell monkey -p cl.avistar.app -c android.intent.category.LAUNCHER 1; }
monkey; sleep 25
adb exec-out screencap -p > capturas/1-inicio.png
for i in 1 2 3; do
  abrir; sleep 30
  adb exec-out screencap -p > capturas/2-autoprueba-$i.png
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml capturas/ui-$i.xml >/dev/null 2>&1
  grep -o 'AUTOPRUEBA[^"]*' capturas/ui-$i.xml | tee capturas/resultado-$i.txt
  grep -q 'AUTOPRUEBA' capturas/ui-$i.xml && break
done
adb logcat -d | grep -iE "tflite|ReactNativeJS|AndroidRuntime|nitro|litert" | tail -200 > capturas/logcat.txt
grep -q 'AUTOPRUEBA OK' capturas/ui-*.xml
