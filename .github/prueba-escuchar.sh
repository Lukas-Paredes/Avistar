set -x
mkdir -p capturas
adb install app/android/app/build/outputs/apk/release/app-release.apk
adb shell pm grant cl.avistar.app android.permission.RECORD_AUDIO
adb logcat -c
foto() { adb exec-out screencap -p > capturas/$1.png; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > capturas/$1.xml; }
tocar() { # toca el elemento cuya etiqueta o texto contiene $1
  adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1
  adb exec-out cat /sdcard/u.xml | python3 -c "
import re,sys
for n in re.findall(r'<node [^>]*>',sys.stdin.read()):
    if '$1' in n:
        a,b,c,d=map(int,re.search(r'bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]',n).groups());print((a+c)//2,(b+d)//2);break" > /tmp/xy
  cat /tmp/xy; adb shell input tap $(cat /tmp/xy)
}
adb shell am start -W -a android.intent.action.VIEW -d "avistar://escuchar?ejemplo=1" cl.avistar.app
sleep 30; foto 0-entrada
adb shell input tap 540 1200; sleep 6; foto 1-ejemplo
adb shell input swipe 540 1700 540 700; sleep 2; foto 2-ejemplo-abajo
tocar 'desc="Start listening'; sleep 9; foto 4-oyendo
tocar 'desc="Stop listening'; sleep 6; foto 5-fin
tocar 'desc="Start listening'; sleep 5; adb shell input keyevent HOME; sleep 4; adb shell dumpsys audio | grep -iA12 "recordings:\|RecordActivityMonitor" > capturas/grabando.txt
adb shell am start -W -n cl.avistar.app/.MainActivity; sleep 5; foto 5b-vuelve
adb shell am start -W -a android.intent.action.VIEW -d "avistar:///" cl.avistar.app
sleep 8; foto 6-bienvenida
tocar 'desc="Skip'; sleep 6; foto 7-region
adb shell input tap 540 2200; sleep 5; foto 8-bienvenida; adb shell input tap 540 2200; sleep 7; foto 9-inicio
adb shell dumpsys meminfo cl.avistar.app | head -40 > capturas/memoria.txt
adb logcat -d | grep -iE "ReactNativeJS|AndroidRuntime|FATAL|canto|onnx|avistar" | tail -200 > capturas/registro.txt
cat capturas/registro.txt | tail -60
true
