<script setup>
import { ref, computed } from 'vue'
import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { Download, Upload, Moon, Vibrate, RotateCcw, ChevronRight } from 'lucide-vue-next'
import { validateBackup, failedQuestions, mean } from '../utils/storage.js'
const props = defineProps({ state: Object })
const emit = defineEmits(['change', 'restore', 'review', 'history'])
const failed = computed(() => failedQuestions(props.state.attempts))
const incoming = ref(null),
  message = ref('')
async function backup() {
  const name = 'ExamDrill-' + new Date().toISOString().slice(0, 10) + '.json'
  if (Capacitor.isNativePlatform()) {
    try {
      const file = await Filesystem.writeFile({
        path: name,
        data: JSON.stringify(props.state, null, 2),
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      })
      await Share.share({
        title: 'Respaldo de ExamDrill',
        files: [file.uri],
        dialogTitle: 'Guardar o compartir respaldo',
      })
    } catch {
      message.value = 'La exportación no se completó.'
    }
    return
  }
  const blob = new Blob([JSON.stringify(props.state, null, 2)], { type: 'application/json' })
  const a = document.createElement('a'),
    url = URL.createObjectURL(blob)
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
async function read(e) {
  const f = e.target.files[0]
  if (!f) return
  incoming.value = null
  message.value = ''
  try {
    incoming.value = validateBackup(JSON.parse(await f.text()))
  } catch {
    message.value = 'Respaldo inválido. Selecciona un JSON exportado por ExamDrill.'
  }
  e.target.value = ''
}
function restore() {
  emit('restore', incoming.value)
  incoming.value = null
}
</script>
<template>
  <div class="page-heading">
    <h1>Ajustes</h1>
    <p>Administra tus preferencias, respaldos y actividad de estudio.</p>
  </div>
  <div class="settings-grid">
    <section class="panel">
      <h2>Preferencias</h2>
      <label class="setting">
        <Moon />
        Modo oscuro
        <input
          type="checkbox"
          role="switch"
          :checked="state.theme === 'dark'"
          @change="$emit('change', 'theme', $event.target.checked ? 'dark' : 'light')"
        />
      </label>
      <label class="setting">
        <Vibrate />
        Vibración al responder
        <input
          type="checkbox"
          role="switch"
          :checked="state.haptics"
          @change="$emit('change', 'haptics', $event.target.checked)"
        />
      </label>
    </section>
    <section class="panel">
      <h2>Respaldo local</h2>
      <p class="muted">Guarda tus mazos, intentos y preferencias en un archivo JSON.</p>
      <div class="action-row">
        <button class="secondary" @click="backup">
          <Download :size="16" />
          Exportar JSON
        </button>
        <button class="secondary" @click="$refs.file.click()">
          <Upload :size="16" />
          Importar JSON
        </button>
      </div>
      <input hidden ref="file" type="file" accept=".json,application/json" @change="read" />
      <p role="alert" class="notice" v-if="message">{{ message }}</p>
      <div class="notice" v-if="incoming">
        <p>
          ¿Reemplazar la biblioteca actual por {{ incoming.decks.length }} mazos y
          {{ incoming.attempts.length }} intentos del respaldo?
        </p>
        <div class="action-row">
          <button class="secondary" @click="incoming = null">Cancelar</button>
          <button class="primary" @click="restore">Restaurar</button>
        </div>
      </div>
    </section>
    <section class="panel">
      <h2>Preguntas falladas</h2>
      <p class="muted">{{ failed.length }} pendientes de repasar en tus mazos.</p>
      <button class="secondary" :disabled="!failed.length" @click="$emit('review', failed)">
        <RotateCcw :size="16" />
        Repasar falladas
      </button>
    </section>
    <section class="panel">
      <h2>Historial de intentos</h2>
      <p v-if="!state.attempts.length" class="muted">Aquí aparecerán tus sesiones completadas.</p>
      <button
        v-for="a in [...state.attempts].reverse()"
        :key="a.id"
        class="history-row"
        @click="$emit('history', a)"
      >
        <span>
          <b>{{ a.title }}</b>
          <small>{{ new Date(a.date).toLocaleDateString('es-CO') }}</small>
        </span>
        <strong>{{ (mean(a.rows) * 5).toFixed(2) }}</strong>
        <ChevronRight :size="15" />
      </button>
    </section>
  </div>
</template>
