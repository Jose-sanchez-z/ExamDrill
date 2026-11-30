<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import {
  X,
  ArrowLeft,
  ChevronRight,
  ClipboardCopy,
  Upload,
  CheckCircle2,
  Save,
} from 'lucide-vue-next'
import ModeIcon from './ModeIcon.vue'
import { itemCount, modes, examples, parseDrill, promptFor } from '../utils/drillParser.js'
import { newId } from '../utils/storage.js'
const emit = defineEmits(['close', 'save'])
const mode = ref(''),
  md = ref(''),
  message = ref(''),
  box = ref(null),
  dialog = ref(null)
const preview = computed(() => parseDrill(md.value, mode.value))
const previous = document.activeElement
onMounted(() => dialog.value.focus())
onBeforeUnmount(() => previous?.focus())
function trap(e) {
  const all = dialog.value.querySelectorAll('button:not(:disabled),textarea,input:not([hidden])')
  if (e.shiftKey && [all[0], dialog.value].includes(document.activeElement)) {
    e.preventDefault()
    all[all.length - 1].focus()
  } else if (!e.shiftKey && document.activeElement === all[all.length - 1]) {
    e.preventDefault()
    all[0].focus()
  }
}
function choose(key) {
  mode.value = key
  message.value = ''
  nextTick(() => box.value?.focus())
}
async function copy() {
  try {
    await navigator.clipboard.writeText(promptFor(mode.value))
    message.value = 'Prompt copiado al portapapeles.'
  } catch {
    message.value = 'Copia el prompt del campo inferior.'
  }
}
async function upload(e) {
  const file = e.target.files[0]
  if (!file) return
  try {
    md.value = await file.text()
    message.value = ''
  } catch {
    message.value = 'No se pudo leer el archivo.'
  }
  e.target.value = ''
}
function save() {
  const { title, items } = preview.value
  if (title && items.length) emit('save', { id: newId(), title, mode: mode.value, items })
}
function back() {
  mode.value = ''
  message.value = ''
}
</script>
<template>
  <div class="overlay" @click.self="$emit('close')">
    <section
      ref="dialog"
      tabindex="-1"
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-heading"
      @keydown.esc="$emit('close')"
      @keydown.tab="trap"
    >
      <div class="between">
        <div class="eyebrow">Paso {{ mode ? 2 : 1 }} de 2</div>
        <button class="icon-btn" @click="$emit('close')" aria-label="Cerrar"><X /></button>
      </div>
      <h2 id="add-heading">{{ mode ? 'Importar Markdown' : 'Agregar mazo' }}</h2>
      <p class="muted">
        {{
          mode
            ? 'Pega el contenido de tu mazo o carga un archivo .md.'
            : 'Elige cómo quieres practicar este mazo.'
        }}
      </p>
      <div v-if="!mode" class="choices">
        <button v-for="(m, k) in modes" :key="k" :class="k" class="mode-choice" @click="choose(k)">
          <span class="mode-tile"><ModeIcon :mode="k" :size="22" /></span>
          <span>
            <b>{{ m.badge }}</b>
            <small>{{ m.description }}</small>
          </span>
          <ChevronRight :size="16" />
        </button>
      </div>
      <template v-else>
        <div class="action-row">
          <button class="secondary" @click="copy">
            <ClipboardCopy :size="16" />
            Copiar Prompt para IA
          </button>
          <button class="secondary" @click="$refs.file.click()">
            <Upload :size="16" />
            Subir .md
          </button>
          <input
            ref="file"
            hidden
            type="file"
            accept=".md,.markdown,text/markdown"
            @change="upload"
          />
        </div>
        <p class="notice" role="status" v-if="message">{{ message }}</p>
        <textarea
          v-if="message.startsWith('Copia el')"
          :value="promptFor(mode)"
          readonly
          aria-label="Prompt para IA"
        />
        <label class="field-label">
          Markdown · {{ modes[mode].badge }}
          <textarea
            ref="box"
            v-model="md"
            :placeholder="examples[mode]"
            rows="8"
            spellcheck="false"
          />
        </label>
        <div class="preview" aria-live="polite">
          <CheckCircle2 :size="16" />
          {{ itemCount(mode, preview.items.length) }}
          {{ preview.items.length === 1 ? 'válida' : 'válidas' }}
          <span v-if="preview.skipped">· {{ preview.skipped }} incompletas</span>
        </div>
        <p class="notice" v-if="md && !preview.title">
          Añade un título con # al comienzo del mazo.
        </p>
        <div class="between modal-actions">
          <button class="secondary" @click="back">
            <ArrowLeft :size="15" />
            Atrás
          </button>
          <button class="primary" :disabled="!preview.title || !preview.items.length" @click="save">
            <Save :size="16" />
            Guardar mazo
          </button>
        </div>
      </template>
    </section>
  </div>
</template>
