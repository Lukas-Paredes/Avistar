# TEMPORAL: elige audios guardados con el selector de Android y anota qué ave sugiere la app.
set -x
mkdir -p capturas audios
U="User-Agent: Mozilla/5.0"
curl -sL -H "$U" -o audios/a1_queltehue.m4a "https://static.inaturalist.org/sounds/895040.m4a"
curl -sL -H "$U" -o audios/a2_hued.wav "https://static.inaturalist.org/sounds/1382174.wav"
curl -sL -H "$U" -o audios/a3_chuncho.mp3 "https://xeno-canto.org/348620/download"
curl -sL -H "$U" -o /tmp/z.mp3 "https://xeno-canto.org/752642/download"
ffmpeg -v error -y -i /tmp/z.mp3 -ac 2 -ar 48000 -c:a libopus audios/a4_zorzal.ogg
ffmpeg -v error -y -i /tmp/z.mp3 -ar 96000 -c:a pcm_s24le audios/a5_zorzal24.wav
head -c 50000 /dev/urandom > audios/a6_roto.mp3
ls -la audios; file audios/*
adb install app/android/app/build/outputs/apk/release/app-release.apk
for f in audios/*; do adb push $f /sdcard/Download/; adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Download/$(basename $f) >/dev/null; done
adb shell content call --uri content://media --method scan_volume --arg external_primary
adb logcat -c
foto() { adb exec-out screencap -p > capturas/$1.png; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > capturas/$1.xml; }
tocar() {
  adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1
  adb exec-out cat /sdcard/u.xml | python3 -c "
import re,sys
for n in re.findall(r'<node [^>]*>',sys.stdin.read()):
    if '$1' in n:
        a,b,c,d=map(int,re.search(r'bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]',n).groups());print((a+c)//2,(b+d)//2);break" > /tmp/xy
  cat /tmp/xy; [ -s /tmp/xy ] && adb shell input tap $(cat /tmp/xy)
}
adb shell am start -W -a android.intent.action.VIEW -d "avistar://escuchar" cl.avistar.app
sleep 25; tocar 'Tap to start'; sleep 8; foto 0-listo
for f in audios/*; do
  n=$(basename $f); b=${n%%.*}
  tocar 'text="Choose an audio file'; sleep 5
  if [ ! -f /tmp/ya ]; then tocar 'Show roots'; sleep 2; tocar 'text="Downloads"'; sleep 3; tocar 'List view'; sleep 2; touch /tmp/ya; fi
  foto selector-$b; tocar "text=\"$b"
  sleep 25; foto $b
  python3 - "$b" >> capturas/resultado.txt <<'P'
import re,sys
b=sys.argv[1]; print(b, '=>', [t for t in re.findall(r' text="([^"]+)"',open(f'capturas/{b}.xml').read())])
P
done
adb shell ls -la /data/data/cl.avistar.app/cache 2>&1 | head
adb logcat -d | grep -iE "ReactNativeJS|AndroidRuntime|FATAL|canto|onnx|avistar" | tail -150 > capturas/registro.txt
cat capturas/resultado.txt
true
