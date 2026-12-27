# TEMPORAL: hace sonar cantos en el micrófono del Android simulado y anota qué responde la app.
set -x
mkdir -p capturas /tmp/g
curl -sL -H "User-Agent: Mozilla/5.0" -o /tmp/z.mp3 "https://xeno-canto.org/752642/download"
curl -sL -o /tmp/r.wav "https://raw.githubusercontent.com/karolpiczak/ESC-50/master/audio/1-17367-A-10.wav"
ffmpeg -v error -y -stream_loop 5 -i /tmp/z.mp3 -t 90 -ar 44100 -ac 1 -f s16le /tmp/zorzal.pcm
ffmpeg -v error -y -stream_loop 18 -i /tmp/r.wav -t 80 -ar 44100 -ac 1 -f s16le /tmp/lluvia.pcm
curl -sL -o /tmp/c.m4a "https://static.inaturalist.org/sounds/2206472.m4a"
ffmpeg -v error -y -stream_loop 9 -i /tmp/c.m4a -t 90 -ar 44100 -ac 1 -f s16le /tmp/chucao.pcm; ls -la /tmp/*.pcm
P=$(find $ANDROID_HOME/emulator -name emulator_controller.proto | head -1); echo "$P"
python3 -m grpc_tools.protoc -I$(dirname $P) --python_out=/tmp/g --grpc_python_out=/tmp/g $P
cat > /tmp/g/sonar.py <<'P'
import sys,time,grpc
import emulator_controller_pb2 as e, emulator_controller_pb2_grpc as g
b=open(sys.argv[1],'rb').read(); n=44100*2//10
f=e.AudioFormat(samplingRate=44100,channels=e.AudioFormat.Mono,format=e.AudioFormat.AUD_FMT_S16)
def it():
    t=time.time()
    for k,i in enumerate(range(0,len(b),n)):
        yield e.AudioPacket(format=f,audio=b[i:i+n]); time.sleep(max(0,t+k*.1-time.time()))
g.EmulatorControllerStub(grpc.insecure_channel('localhost:8554')).injectAudio(it())
print('sonado')
P
adb install x86.apk
adb logcat -c
foto() { adb exec-out screencap -p > capturas/$1.png; }
textos() { adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml | python3 -c "import re,sys;print('$1','=>',re.findall(r' text=\"([^\"]+)\"',sys.stdin.read()))" >> capturas/resultado.txt; }
adb shell pm grant cl.avistar.app android.permission.RECORD_AUDIO
adb shell cmd locale set-app-locales cl.avistar.app --user 0 --locales es-CL
adb shell settings put global hide_error_dialogs 1; sleep 15
adb shell cmd connectivity airplane-mode enable; sleep 4
abrir() {
adb shell am start -W -a android.intent.action.VIEW -d "avistar://escuchar" cl.avistar.app
sleep 25
for k in 1 2 3 4 5 6 7 8; do
  adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > /tmp/u.xml
  if grep -q "responding" /tmp/u.xml; then adb shell input tap 400 1358; sleep 2; continue; fi
  if grep -q "Toca para comenzar" /tmp/u.xml; then adb shell input tap 540 1200; elif grep -q "Elegir un audio" /tmp/u.xml; then break; fi; sleep 6
done
}
abrir; textos 0-listo
for c in lluvia zorzal chucao; do
  # El chucao va en la primera escucha de la app recién abierta, con el simulador ya usado.
  [ $c = chucao ] && { adb shell am force-stop cl.avistar.app; sleep 2; abrir; }
  python3 /tmp/g/sonar.py /tmp/$c.pcm > capturas/$c-sonar.txt 2>&1 & S=$!
  sleep 8; adb shell input tap 540 1975
  for i in 01 02 03 04 05 06 07 08 09 10 11 12; do foto $c-$i; sleep 1; done
  [ $c = lluvia ] && adb shell input tap 540 1975
  sleep 7; foto $c-fin; kill $S
  adb shell input swipe 500 1500 500 700; sleep 2; foto $c-fin-abajo; adb shell input swipe 500 700 500 1500; sleep 1
done
adb logcat -d | grep -iE "ReactNativeJS|AndroidRuntime|FATAL|canto|onnx|avistar" | tail -200 > capturas/registro.txt
cat capturas/resultado.txt capturas/*sonar.txt
true
