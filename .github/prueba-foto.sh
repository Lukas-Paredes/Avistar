#!/bin/bash
# TEMPORAL: instala la APK en el Android simulado, abre la autoprueba de la foto y guarda lo que muestra.
set -x
mkdir -p capturas
adb wait-for-device; until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 3; done
sleep 60
adb install -r app/android/app/build/outputs/apk/release/app-release.apk
adb logcat -c
quitar_avisos() {  # "X isn't responding" → tocar "Wait"
  for k in 1 2 3 4 5; do
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml /tmp/ui.xml >/dev/null 2>&1
    grep -q "isn't responding" /tmp/ui.xml || return 0
    b=$(grep -o 'text="Wait"[^>]*bounds="\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]' /tmp/ui.xml | grep -o '\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]')
    x=$(echo "$b" | sed -E 's/\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]/\1 \3/' | awk '{print int(($1+$2)/2)}')
    y=$(echo "$b" | sed -E 's/\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]/\2 \4/' | awk '{print int(($1+$2)/2)}')
    adb shell input tap "$x" "$y"; sleep 3
  done
}
quitar_avisos
adb shell am start -W -n cl.avistar.app/.MainActivity; sleep 30; quitar_avisos
adb exec-out screencap -p > capturas/1-inicio.png
for i in 1 2 3 4; do
  adb shell am start -W -a android.intent.action.VIEW -d "avistar://foto-ave?prueba=1" cl.avistar.app; sleep 35; quitar_avisos
  adb exec-out screencap -p > capturas/2-autoprueba-$i.png
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml capturas/ui-$i.xml >/dev/null 2>&1
  grep -o 'AUTOPRUEBA[^"]*' capturas/ui-$i.xml | tee capturas/resultado-$i.txt
  grep -q 'AUTOPRUEBA' capturas/ui-$i.xml && break
done
adb shell pidof cl.avistar.app > capturas/pid.txt
adb logcat -d | grep -iE "ReactNativeJS|AndroidRuntime|nitro|litert|tflite|avistar" | grep -v Chimera | tail -300 > capturas/logcat.txt
grep -q 'AUTOPRUEBA OK' capturas/ui-*.xml
