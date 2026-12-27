package cl.avistar.canto

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.net.Uri
import android.provider.OpenableColumns
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * Pasa 3 segundos de audio por el motor y devuelve un puntaje (0 a 1) por clase, en el orden de
 * datos/procesados/motor_canto.json. Todo ocurre en el teléfono: el audio no se guarda ni se envía.
 */
class ReconocerCantoModule : Module() {
  private val candado = Any()
  private var sesion: OrtSession? = null

  override fun definition() = ModuleDefinition {
    Name("ReconocerCanto")

    // Abrir el motor demora un par de segundos: se llama al entrar a la pantalla.
    AsyncFunction("preparar") {
      synchronized(candado) { abrir() }
      true
    }

    // audio: Float32 mono a 32 kHz, en bytes little-endian.
    AsyncFunction("reconocer") { audio: ByteArray ->
      val muestras = ByteBuffer.wrap(audio).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer()
      val largo = muestras.remaining().toLong()
      val directo = ByteBuffer.allocateDirect(audio.size).order(ByteOrder.nativeOrder()).asFloatBuffer()
      directo.put(muestras)
      directo.rewind()
      synchronized(candado) {
        val s = abrir()
        OnnxTensor.createTensor(OrtEnvironment.getEnvironment(), directo, longArrayOf(1, largo)).use { entrada ->
          s.run(mapOf("input" to entrada), setOf("predictions")).use { salida ->
            @Suppress("UNCHECKED_CAST")
            (salida[0].value as Array<FloatArray>)[0].map { it.toDouble() }
          }
        }
      }
    }

    // Un audio que la persona eligió (content:// o file://) → Float32 mono a 32 kHz, en bytes little-endian.
    AsyncFunction("leerAudio") { uri: String, maximoSegundos: Int ->
      val contexto = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      LectorDeAudio(contexto).leer(Uri.parse(uri), maximoSegundos)
    }

    // El nombre que la persona ve en su teléfono (la dirección del archivo suele ser solo un número).
    AsyncFunction("nombreAudio") { uri: String ->
      val contexto = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      contexto.contentResolver.query(Uri.parse(uri), arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
        ?.use { if (it.moveToFirst()) it.getString(0) else null }
    }

    // Al salir de la pantalla se suelta la memoria.
    AsyncFunction("soltar") {
      synchronized(candado) { cerrar() }
    }

    OnDestroy {
      synchronized(candado) { cerrar() }
    }
  }

  private fun cerrar() {
    sesion?.close()
    sesion = null
  }

  private fun abrir(): OrtSession {
    sesion?.let { return it }
    val contexto = appContext.reactContext ?: throw Exceptions.ReactContextLost()
    // Se copia una vez por versión instalada, para que el sistema lo lea del disco y no ocupe el doble de memoria.
    val instalada = contexto.packageManager.getPackageInfo(contexto.packageName, 0).lastUpdateTime
    val carpeta = File(contexto.noBackupFilesDir, "motor_canto").apply { mkdirs() }
    val archivo = File(carpeta, "$instalada.onnx")
    if (!archivo.exists()) {
      carpeta.listFiles()?.forEach { it.delete() }
      val temporal = File(carpeta, "copiando")
      contexto.assets.open("motor_canto.onnx").use { de -> temporal.outputStream().use { de.copyTo(it) } }
      if (!temporal.renameTo(archivo)) throw IllegalStateException("No se pudo guardar el motor")
    }
    val opciones = OrtSession.SessionOptions().apply { setIntraOpNumThreads(2) }
    return OrtEnvironment.getEnvironment().createSession(archivo.path, opciones).also { sesion = it }
  }
}
