# TEMPORAL: canta por un micrófono falso y elige audios guardados; anota qué responde la app.
set -x
mkdir -p capturas audios
U="User-Agent: Mozilla/5.0"
curl -sL -H "$U" -o audios/a1_queltehue.m4a "https://static.inaturalist.org/sounds/895040.m4a"
curl -sL -H "$U" -o audios/a2_rayadito.wav "https://static.inaturalist.org/sounds/2199913.wav"
curl -sL -H "$U" -o /tmp/z.mp3 "https://xeno-canto.org/752642/download"
ffmpeg -v error -y -stream_loop 5 -i /tmp/z.mp3 -t 90 -ar 48000 -ac 2 /tmp/zorzal.wav
curl -sL -o /tmp/r.wav "https://raw.githubusercontent.com/karolpiczak/ESC-50/master/audio/1-17367-A-10.wav"
ffmpeg -v error -y -stream_loop 6 -i /tmp/r.wav -ar 48000 -ac 2 /tmp/lluvia.wav
file audios/* /tmp/*.wav
adb install app/android/app/build/outputs/apk/release/app-release.apk
for f in audios/*; do adb push $f /sdcard/Download/; done
adb shell content call --uri content://media --method scan_volume --arg external_primary
adb logcat -c
foto() { adb exec-out screencap -p > capturas/$1.png; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > capturas/$1.xml; textos $1; }
textos() { python3 - "$1" >> capturas/resultado.txt <<'P'
import re,sys
b=sys.argv[1]; print(b, '=>', re.findall(r' text="([^"]+)"',open(f'capturas/{b}.xml').read()))
P
}
tocar() {
  adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1
  adb exec-out cat /sdcard/u.xml | python3 -c "
import re,sys
for n in re.findall(r'<node [^>]*>',sys.stdin.read()):
    if re.search(sys.argv[1],n):
        a,b,c,d=map(int,re.search(r'bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]',n).groups());print((a+c)//2,(b+d)//2);break" "$1" > /tmp/xy
  cat /tmp/xy; [ -s /tmp/xy ] && adb shell input tap $(cat /tmp/xy)
}
adb shell pm grant cl.avistar.app android.permission.RECORD_AUDIO
adb shell cmd locale set-app-locales cl.avistar.app --user 0 --locales es-CL
adb shell settings put global hide_error_dialogs 1; sleep 15; tocar 'text="Wait"'
adb emu avd hostmicon
adb shell cmd connectivity airplane-mode enable; sleep 4
adb shell am start -W -a android.intent.action.VIEW -d "avistar://escuchar" cl.avistar.app
sleep 25; tocar 'text="Wait"'; tocar 'Tap to start|Toca para'; sleep 8; foto 0-listo
MIC='desc="(Start listening|Empezar a escuchar)'
# 1. Un zorzal por el micrófono: tiene que parar sola.
paplay --device=falso /tmp/zorzal.wav & P=$!
tocar "$MIC"
for i in 1 2 3 4 5 6 7 8; do adb exec-out screencap -p > capturas/m1-$i.png; [ $i = 3 ] && pactl list source-outputs > capturas/pulse.txt; sleep 1.5; done
sleep 10; foto m2-zorzal
grep -q 'text="Toca el mic' capturas/m2-zorzal.xml && { echo 'EL PRIMER TOQUE NO PARTIO' >> capturas/resultado.txt; tocar "$MIC"; sleep 3; adb exec-out screencap -p > capturas/m4-otra-vez.png; sleep 22; foto m5-otra-vez; }
kill $P
adb shell input swipe 500 1500 500 500; sleep 2; foto m3-zorzal-abajo
# 2. Lluvia por el micrófono: no tiene que nombrar nada.
paplay --device=falso /tmp/lluvia.wav & P=$!
tocar "$MIC"; sleep 14; adb exec-out screencap -p > capturas/n1-lluvia.png
tocar 'desc="(Stop listening|Parar de escuchar)'; sleep 8; foto n2-lluvia; kill $P
# 3. Audios guardados.
for f in audios/a*; do
  n=$(basename $f); b=${n%%.*}
  tocar 'text="(Choose an audio file|Elegir un audio)'; sleep 5
  if [ ! -f /tmp/ya ]; then tocar 'Show roots'; sleep 2; tocar 'text="Downloads"'; sleep 3; tocar 'List view'; sleep 2; touch /tmp/ya; fi
  tocar "text=\"$b"; sleep 25; foto $b
done
tocar 'text="(Compare with the closest|Comparar con las)'; sleep 3; foto d2-parecidas
adb logcat -d | grep -iE "AudioRecord|AudioFlinger|ReactNativeJS|AndroidRuntime|FATAL|canto|onnx|avistar" | tail -400 > capturas/registro.txt
cat capturas/resultado.txt
true
