<script setup>
import { ref, watch, onMounted } from 'vue'
import {
  LayoutDashboard,
  Timer,
  Settings2,
  ChevronRight,
  PanelLeft,
  Sun,
  Moon,
  HardDrive,
  CircleCheck,
} from 'lucide-vue-next'
import Dashboard from './components/Dashboard.vue'
import AddDeck from './components/AddDeck.vue'
import ExamBuilder from './components/ExamBuilder.vue'
import Settings from './components/Settings.vue'
import StudySession from './components/StudySession.vue'
import Results from './components/Results.vue'
import { load, save, fresh, keyOf } from './utils/storage.js'

const tabs = [
  { name: 'Inicio', icon: LayoutDashboard },
  { name: 'Simulacro', icon: Timer },
  { name: 'Ajustes', icon: Settings2 },
]
const state = ref(fresh()),
  ready = ref(false),
  tab = ref('Inicio'),
  adding = ref(false),
  session = ref(null),
  result = ref(null),
  note = ref(''),
  storageError = ref('')
const today = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(new Date())
let writes = Promise.resolve(),
  noteTimer
function persist() {
  const snapshot = JSON.parse(JSON.stringify(state.value))
  writes = writes
    .then(() => save(snapshot))
    .then(() => {
      storageError.value = ''
    })
    .catch(() => {
      storageError.value =
        'No se pudo guardar en este dispositivo. Exporta un respaldo desde Ajustes.'
    })
}
onMounted(async () => {
  try {
    state.value = await load()
    persist()
  } catch {
    storageError.value =
      'El almacenamiento local no está disponible. Exporta tus datos antes de salir.'
  }
  ready.value = true
})
watch(
  () => state.value.theme,
  (v) => {
    document.documentElement.dataset.theme = v
  },
  { immediate: true },
)
function notify(msg) {
  note.value = msg
  clearTimeout(noteTimer)
  noteTimer = setTimeout(() => (note.value = ''), 3200)
}
function change(k, v) {
  state.value[k] = v
  persist()
}
function restore(s) {
  state.value = s
  persist()
  notify('Respaldo importado')
}
function add(d) {
  state.value.decks.unshift(d)
  persist()
  adding.value = false
  notify('Mazo agregado')
}
function open(s) {
  result.value = null
  session.value = s
  window.scrollTo(0, 0)
}
function study(deck) {
  open({
    title: deck.title,
    entries: deck.items.map((item) => ({ deck, item })),
    minutes: 0,
    exam: false,
  })
}
function review(rows) {
  const pending = new Set(rows.map((r) => keyOf(r.deckId, r.itemId)))
  const entries = state.value.decks.flatMap((deck) =>
    deck.items.filter((q) => pending.has(keyOf(deck.id, q.id))).map((item) => ({ deck, item })),
  )
  if (entries.length) open({ title: 'Repaso de falladas', entries, minutes: 0, exam: false })
}
function finish(a) {
  state.value.attempts.push(a)
  persist()
  session.value = null
  result.value = a
  window.scrollTo(0, 0)
}
function go(name) {
  tab.value = name
  session.value = null
  result.value = null
  window.scrollTo(0, 0)
}
function history(a) {
  result.value = a
  window.scrollTo(0, 0)
}
</script>
<template>
  <div v-if="ready">
    <StudySession
      v-if="session"
      :session="session"
      :haptics="state.haptics"
      @exit="go('Inicio')"
      @finish="finish"
    />
    <Results
      v-else-if="result"
      :attempt="result"
      :decks="state.decks"
      @home="go('Inicio')"
      @review="review"
    />
    <div v-else class="layout">
      <aside class="sidebar">
        <div class="brand">
          <img src="/icon.svg" alt="" />
          ExamDrill
        </div>
        <div class="side-line" />
        <div class="nav-caption">Navegación</div>
        <nav aria-label="Navegación principal">
          <button
            v-for="t in tabs"
            :key="t.name"
            :class="{ current: tab === t.name }"
            @click="go(t.name)"
          >
            <component :is="t.icon" :size="18" />
            {{ t.name }}
            <i v-if="tab === t.name" />
          </button>
        </nav>
        <div class="side-bottom">
          <div class="local-icon"><HardDrive :size="18" /></div>
          <div>
            <b>Espacio local</b>
            <small>
              <i />
              En este dispositivo
            </small>
          </div>
        </div>
      </aside>
      <div class="workspace">
        <header class="topbar">
          <div class="crumb">
            <PanelLeft :size="16" />
            <span class="divider" />
            <span>Espacio de estudio</span>
            <ChevronRight :size="13" />
            <b>{{ tab }}</b>
          </div>
          <div class="mobile-brand">
            <img src="/icon.svg" alt="" />
            ExamDrill
          </div>
          <div class="topright">
            <span class="date">{{ today }}</span>
            <button
              class="theme-btn"
              :aria-label="state.theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'"
              @click="change('theme', state.theme === 'dark' ? 'light' : 'dark')"
            >
              <component :is="state.theme === 'dark' ? Sun : Moon" :size="17" />
            </button>
          </div>
        </header>
        <main class="content">
          <Dashboard v-if="tab === 'Inicio'" :state="state" @add="adding = true" @study="study" />
          <ExamBuilder v-else-if="tab === 'Simulacro'" :decks="state.decks" @begin="open" />
          <Settings
            v-else
            :state="state"
            @change="change"
            @restore="restore"
            @review="review"
            @history="history"
          />
        </main>
      </div>
      <nav class="bottom-nav" aria-label="Navegación móvil">
        <button
          v-for="t in tabs"
          :key="t.name"
          :class="{ current: tab === t.name }"
          @click="go(t.name)"
        >
          <component :is="t.icon" :size="20" />
          {{ t.name }}
        </button>
      </nav>
    </div>
    <AddDeck v-if="adding" @close="adding = false" @save="add" />
    <div v-if="note || storageError" class="toast" role="status">
      <CircleCheck :size="16" />
      {{ storageError || note }}
    </div>
  </div>
  <div v-else class="loading">Cargando biblioteca…</div>
</template>
