import { ref, onBeforeUnmount } from 'vue'
import { Capacitor } from '@capacitor/core'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { Haptics, ImpactStyle } from '@capacitor/haptics'

export async function vibrate() {
  try {
    if (Capacitor.isNativePlatform()) await Haptics.impact({ style: ImpactStyle.Light })
    else navigator.vibrate?.(30)
  } catch {
    /* Haptics may be unavailable on this device. */
  }
}

export function useSpeechInput(onText, onFinal) {
  const listening = ref(false),
    error = ref('')
  let browser,
    generation = 0
  const native = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
  function cancel() {
    generation++
    if (listening.value) {
      if (native) SpeechRecognition.stop().catch(() => {})
      else browser?.abort()
    }
    listening.value = false
  }
  async function start() {
    if (listening.value) return
    const token = ++generation
    let transcript = ''
    error.value = ''
    listening.value = true
    try {
      if (native) {
        if (!(await SpeechRecognition.available()).available)
          throw Error('Este dispositivo no dispone de reconocimiento de voz.')
        let permission = await SpeechRecognition.checkPermissions()
        if (permission.speechRecognition !== 'granted')
          permission = await SpeechRecognition.requestPermissions()
        if (token !== generation) return
        if (permission.speechRecognition !== 'granted')
          throw Error('Habilita el permiso del micrófono o escribe tu respuesta.')
        const result = await SpeechRecognition.start({
          language: 'es-CO',
          maxResults: 1,
          partialResults: false,
          popup: true,
        })
        if (token !== generation) return
        transcript = result.matches?.[0] ?? ''
        listening.value = false
        if (transcript) {
          onText(transcript)
          onFinal()
        } else error.value = 'No se detectó voz. Puedes intentar de nuevo.'
      } else {
        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!Recognition)
          throw Error(
            'El dictado no está disponible en este navegador. Puedes escribir tu respuesta.',
          )
        browser = new Recognition()
        browser.lang = 'es-CO'
        browser.interimResults = true
        browser.onresult = (e) => {
          if (token !== generation) return
          transcript = Array.from(e.results, (r) => r[0].transcript).join(' ')
          onText(transcript)
        }
        browser.onerror = (e) => {
          if (token !== generation) return
          transcript = ''
          error.value =
            e.error === 'not-allowed'
              ? 'Permite el acceso al micrófono o escribe tu respuesta.'
              : 'El dictado se interrumpió. Puedes continuar por escrito.'
        }
        browser.onend = () => {
          if (token !== generation) return
          listening.value = false
          if (transcript.trim()) onFinal()
        }
        browser.start()
      }
    } catch (e) {
      if (token !== generation) return
      listening.value = false
      error.value = e.message || 'No se pudo iniciar el dictado.'
    }
  }
  function stop() {
    if (native) SpeechRecognition.stop().catch(cancel)
    else browser?.stop()
  }
  onBeforeUnmount(cancel)
  return { start, stop, cancel, listening, error }
}
