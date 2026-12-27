package cl.avistar.canto

import android.content.Context
import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import java.io.File
import java.io.IOException
import java.nio.ByteBuffer
import java.nio.ByteOrder

private const val HZ = 32000
private const val ESPERA_US = 10_000L
private const val LIMITE_MS = 60_000L

/**
 * Abre un audio del teléfono (mp3, m4a, ogg, wav… lo que Android sepa leer) y lo entrega como lo pide el motor.
 * No guarda nada: si hace falta una copia temporal, se borra al terminar.
 */
class LectorDeAudio(private val contexto: Context) {
  fun leer(uri: Uri, maximoSegundos: Int): ByteArray {
    val lector = MediaExtractor()
    var copia: File? = null
    try {
      try {
        lector.setDataSource(contexto, uri, null)
      } catch (e: IOException) {
        // Algunos archivos (los de la nube, por ejemplo) no se pueden leer directo: se copian un momento.
        val temporal = File.createTempFile("audio", null, contexto.cacheDir).also { copia = it }
        val entrada = contexto.contentResolver.openInputStream(uri) ?: throw e
        entrada.use { de -> temporal.outputStream().use { de.copyTo(it) } }
        lector.setDataSource(temporal.path)
      }
      val pista = (0 until lector.trackCount).firstOrNull { tipo(lector.getTrackFormat(it)).startsWith("audio/") }
        ?: throw IOException("El archivo no tiene sonido")
      lector.selectTrack(pista)
      val formato = lector.getTrackFormat(pista)
      val salida = Mono32k(maximoSegundos * HZ)
      if (tipo(formato) == "audio/raw") leerDirecto(lector, formato, salida) else decodificar(lector, formato, salida)
      return salida.bytes()
    } finally {
      lector.release()
      copia?.delete()
    }
  }

  private fun tipo(f: MediaFormat) = f.getString(MediaFormat.KEY_MIME) ?: ""

  /** WAV: ya viene sin comprimir. */
  private fun leerDirecto(lector: MediaExtractor, formato: MediaFormat, salida: Mono32k) {
    val tamano = if (formato.containsKey(MediaFormat.KEY_MAX_INPUT_SIZE)) formato.getInteger(MediaFormat.KEY_MAX_INPUT_SIZE) else 0
    val b = ByteBuffer.allocateDirect(maxOf(tamano, 1 shl 18))
    while (!salida.lleno) {
      b.clear()
      val n = lector.readSampleData(b, 0)
      if (n < 0) break
      b.position(0).limit(n)
      salida.agregar(b, formato)
      lector.advance()
    }
  }

  private fun decodificar(lector: MediaExtractor, formato: MediaFormat, salida: Mono32k) {
    val codec = MediaCodec.createDecoderByType(tipo(formato))
    try {
      codec.configure(formato, null, null, 0)
      codec.start()
      val info = MediaCodec.BufferInfo()
      val limite = System.currentTimeMillis() + LIMITE_MS
      var entradaLista = false
      while (!salida.lleno) {
        if (System.currentTimeMillis() > limite) throw IOException("El audio demoró demasiado en abrirse")
        if (!entradaLista) {
          val i = codec.dequeueInputBuffer(ESPERA_US)
          if (i >= 0) {
            val n = lector.readSampleData(codec.getInputBuffer(i)!!, 0)
            if (n < 0) {
              codec.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
              entradaLista = true
            } else {
              codec.queueInputBuffer(i, 0, n, lector.sampleTime, 0)
              lector.advance()
            }
          }
        }
        val o = codec.dequeueOutputBuffer(info, ESPERA_US)
        if (o >= 0) {
          if (info.size > 0) {
            val b = codec.getOutputBuffer(o)!!
            b.position(info.offset).limit(info.offset + info.size)
            salida.agregar(b, codec.getOutputFormat(o))
          }
          codec.releaseOutputBuffer(o, false)
          if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break
        }
      }
    } finally {
      codec.release()
    }
  }
}

/** Va juntando el sonido en un solo canal y a 32 kHz, hasta un máximo de muestras. */
private class Mono32k(private val maximo: Int) {
  private var muestras = FloatArray(minOf(maximo, HZ * 20))
  private var n = 0
  private var anterior = 0f
  private var posicion = 0.0
  private var suma = 0f
  private var sumadas = 0
  val lleno get() = n >= maximo

  fun agregar(crudo: ByteBuffer, f: MediaFormat) {
    val canales = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
    val hz = f.getInteger(MediaFormat.KEY_SAMPLE_RATE)
    val tipo = if (f.containsKey(MediaFormat.KEY_PCM_ENCODING)) f.getInteger(MediaFormat.KEY_PCM_ENCODING) else AudioFormat.ENCODING_PCM_16BIT
    val b = crudo.slice().order(ByteOrder.nativeOrder())
    val ancho = when (tipo) {
      AudioFormat.ENCODING_PCM_8BIT -> 1
      AudioFormat.ENCODING_PCM_16BIT -> 2
      AudioFormat.ENCODING_PCM_24BIT_PACKED -> 3
      AudioFormat.ENCODING_PCM_32BIT, AudioFormat.ENCODING_PCM_FLOAT -> 4
      else -> throw IOException("Formato de audio desconocido: $tipo")
    }
    // Grabadoras de 96 o 192 kHz: primero se promedian muestras vecinas para no meter ultrasonido como ruido.
    val grupo = maxOf(1, hz / (HZ + HZ / 2))
    val paso = hz.toDouble() / grupo / HZ
    repeat(b.remaining() / (ancho * canales)) {
      var s = 0f
      repeat(canales) {
        s += when (tipo) {
          AudioFormat.ENCODING_PCM_8BIT -> ((b.get().toInt() and 0xFF) - 128) / 128f
          AudioFormat.ENCODING_PCM_16BIT -> b.short / 32768f
          AudioFormat.ENCODING_PCM_24BIT_PACKED -> ((b.get().toInt() and 0xFF) or ((b.get().toInt() and 0xFF) shl 8) or (b.get().toInt() shl 16)) / 8388608f
          AudioFormat.ENCODING_PCM_FLOAT -> b.float
          else -> b.int / 2147483648f
        }
      }
      suma += s / canales
      if (++sumadas >= grupo) {
        poner(suma / sumadas, paso)
        suma = 0f
        sumadas = 0
      }
    }
  }

  /** Interpola entre la muestra anterior y esta. */
  private fun poner(x: Float, paso: Double) {
    while (posicion < 1) {
      if (lleno) return
      if (n == muestras.size) muestras = muestras.copyOf(minOf(maximo, n * 2))
      muestras[n++] = anterior + (x - anterior) * posicion.toFloat()
      posicion += paso
    }
    posicion -= 1
    anterior = x
  }

  fun bytes(): ByteArray {
    val b = ByteBuffer.allocate(n * 4).order(ByteOrder.LITTLE_ENDIAN)
    b.asFloatBuffer().put(muestras, 0, n)
    return b.array()
  }
}
