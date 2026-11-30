<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import {
  X,
  Timer,
  Check,
  Mic,
  MicOff,
  ArrowRight,
  RotateCcw,
  Pencil,
  RefreshCw,
} from 'lucide-vue-next'
import ModeIcon from './ModeIcon.vue'
import RichText from './RichText.vue'
import { modes, normalize, oralCoverage } from '../utils/drillParser.js'
import { newId } from '../utils/storage.js'
import { useSpeechInput, vibrate } from '../composables/useSpeechInput.js'
const props = defineProps({ session: Object, haptics: Boolean })
const emit = defineEmits(['exit', 'finish'])
const index = ref(0),
  rows = ref([]),
  choice = ref(null),
  typed = ref(''),
  flipped = ref(false),
  judged = ref(false),
  exitPrompt = ref(false)
const current = computed(() => props.session.entries[index.value]),
  deck = computed(() => current.value.deck),
  q = computed(() => current.value.item)
const exam = props.session.exam,
  total = props.session.entries.length
const timer = ref(props.session.minutes * 60 || 0),
  deadline = Date.now() + timer.value * 1000
let interval,
  finished = false,
  touchX,
  touchY
const choiceMode = computed(() => ['quiz', 'true_false'].includes(deck.value.mode))
const coverage = computed(() =>
  deck.value.mode === 'oral_defense' ? oralCoverage(typed.value, q.value.keys) : null,
)
const complete = computed(() =>
  choiceMode.value
    ? choice.value !== null
    : deck.value.mode === 'flashcards' && !exam
      ? choice.value !== null
      : !!typed.value.trim(),
)
const score = computed(() => {
  if (!complete.value) return 0
  if (choiceMode.value) return Number(choice.value === q.value.correct)
  if (deck.value.mode === 'oral_defense') return coverage.value.score
  return exam ? Number(normalize(typed.value) === normalize(q.value.answer)) : Number(choice.value)
})
const successes = computed(
  () => rows.value.filter((r) => r.score === 1).length + Number(judged.value && score.value === 1),
)
const streak = computed(() => {
  let n = 0
  for (const s of [
    ...rows.value.map((r) => r.score),
    ...(judged.value ? [score.value] : []),
  ].reverse()) {
    if (s !== 1) break
    n++
  }
  return n
})
const { start, stop, cancel, listening, error } = useSpeechInput(
  (text) => {
    typed.value = text
  },
  () => {
    if (!exam) judge()
  },
)
function judge() {
  if (!complete.value || judged.value || exam) return
  judged.value = true
  if (props.haptics) vibrate()
}
function pick(n) {
  if (!judged.value) {
    choice.value = n
    judge()
  }
}
function row() {
  const answer = !complete.value
    ? ''
    : choiceMode.value
      ? q.value.options[choice.value]
      : deck.value.mode === 'flashcards' && !exam
        ? choice.value
          ? 'Dominada'
          : 'Repetir luego'
        : typed.value.trim()
  return { deckId: deck.value.id, itemId: q.value.id, answer, score: score.value }
}
function finish(expired = false) {
  if (finished) return
  finished = true
  clearInterval(interval)
  cancel()
  const answers = [...rows.value, row()]
  for (const entry of props.session.entries.slice(index.value + 1))
    answers.push({ deckId: entry.deck.id, itemId: entry.item.id, answer: '', score: 0 })
  emit('finish', {
    id: newId(),
    date: new Date().toISOString(),
    title: props.session.title,
    exam: !!exam,
    expired,
    rows: answers,
  })
}
function next() {
  if (!complete.value || finished) return
  if (index.value === total - 1) {
    finish()
    return
  }
  rows.value.push(row())
  cancel()
  error.value = ''
  index.value++
  choice.value = null
  typed.value = ''
  flipped.value = false
  judged.value = false
}
function markCard(value) {
  choice.value = value
  if (props.haptics) vibrate()
  next()
}
function swipe(e) {
  if (!flipped.value || touchX == null) return
  const dx = e.changedTouches[0].clientX - touchX,
    dy = e.changedTouches[0].clientY - touchY
  touchX = null
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    e.preventDefault()
    markCard(dx > 0)
  }
}
onMounted(() => {
  if (timer.value) {
    function tick() {
      timer.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      if (!timer.value) finish(true)
    }
    interval = setInterval(tick, 250)
  }
})
onBeforeUnmount(() => clearInterval(interval))
function startSwipe(event) {
  touchX = event.touches[0].clientX
  touchY = event.touches[0].clientY
}
</script>
<template>
  <main class="session-shell">
    <header class="session-top">
      <button class="icon-btn" aria-label="Salir de la sesión" @click="exitPrompt = true">
        <X />
      </button>
      <b>{{ session.title }}</b>
      <span v-if="session.minutes" class="timer">
        <Timer :size="16" />
        {{ Math.floor(timer / 60) }}:{{ String(timer % 60).padStart(2, '0') }}
      </span>
      <span v-else class="muted">{{ exam ? 'Simulacro' : 'Práctica' }}</span>
    </header>
    <div class="progress-label">
      <span>Pregunta {{ index + 1 }} de {{ total }}</span>
      <span v-if="!exam">{{ successes }} aciertos</span>
    </div>
    <div class="progress-track"><div :style="{ width: ((index + 1) / total) * 100 + '%' }" /></div>
    <section class="question-panel" :class="deck.mode">
      <span class="badge">
        <ModeIcon :mode="deck.mode" />
        {{ modes[deck.mode].badge }}
      </span>
      <template v-if="deck.mode === 'flashcards' && !exam">
        <button
          class="flip-card"
          :class="{ flipped }"
          @click="flipped = !flipped"
          @touchstart="startSwipe"
          @touchend="swipe"
        >
          <div class="flip-inner">
            <div class="flip-face" :aria-hidden="flipped">
              <small>Frente</small>
              <RichText :text="q.prompt" />
              <small>
                <RefreshCw :size="14" />
                Toca para voltear
              </small>
            </div>
            <div class="flip-face back" :aria-hidden="!flipped">
              <small>Reverso</small>
              <RichText :text="q.answer" />
              <small v-if="q.tip">{{ q.tip }}</small>
            </div>
          </div>
        </button>
        <div class="action-row equal">
          <button class="secondary" :disabled="!flipped" @click="markCard(false)">
            <RotateCcw :size="16" />
            Repetir luego
          </button>
          <button class="primary" :disabled="!flipped" @click="markCard(true)">
            <Check :size="16" />
            Dominada
          </button>
        </div>
      </template>
      <template v-else>
        <h2 class="question"><RichText :text="q.prompt" /></h2>
        <div v-if="choiceMode" class="options" :class="{ binary: deck.mode === 'true_false' }">
          <button
            v-for="(option, i) in q.options"
            :key="i"
            :disabled="judged"
            :aria-pressed="choice === i"
            :class="{
              selected: choice === i,
              correct: judged && i === q.correct,
              incorrect: judged && choice === i && i !== q.correct,
            }"
            @click="pick(i)"
          >
            <span v-if="deck.mode === 'quiz'" class="letter">
              {{ String.fromCharCode(65 + i) }}
            </span>
            <RichText :text="option" />
            <Check v-if="judged && i === q.correct" :size="18" />
          </button>
        </div>
        <template v-else>
          <button
            v-if="deck.mode === 'oral_defense' && !judged"
            class="voice"
            @click="listening ? stop() : start()"
          >
            <component :is="listening ? MicOff : Mic" />
            {{ listening ? 'Finalizar dictado' : 'Responder hablando' }}
          </button>
          <p class="notice" v-if="error" role="status">{{ error }}</p>
          <label class="field-label">
            Tu respuesta
            <textarea
              v-model="typed"
              rows="4"
              :readonly="judged"
              :placeholder="
                deck.mode === 'oral_defense'
                  ? 'Explica tu respuesta con tus palabras…'
                  : 'Escribe el texto del reverso…'
              "
            />
          </label>
        </template>
        <div v-if="judged" aria-live="polite" class="feedback">
          <template v-if="coverage">
            <b>Cobertura de claves · {{ Math.round(coverage.score * 100) }}%</b>
            <div class="key-list">
              <span
                v-for="k in q.keys"
                :key="k"
                :class="coverage.hits.includes(k) ? 'hit' : 'miss'"
              >
                {{ k }}
              </span>
            </div>
            <b>Respuesta modelo</b>
            <RichText :text="q.model" />
            <button class="text-btn" @click="judged = false">
              <Pencil :size="14" />
              Editar respuesta
            </button>
          </template>
          <template v-else>
            <b>{{ score ? 'Respuesta correcta' : 'Respuesta incorrecta' }}</b>
            <RichText :text="q.explanation" />
            <small v-if="deck.mode === 'true_false'">Racha actual · {{ streak }}</small>
          </template>
        </div>
        <button
          v-if="!choiceMode && !exam && !judged"
          class="primary next"
          :disabled="!complete || listening"
          @click="judge"
        >
          Evaluar respuesta
          <Check :size="15" />
        </button>
        <button
          v-if="exam || judged"
          class="primary next"
          :disabled="!complete || listening"
          @click="next"
        >
          {{ index + 1 === total ? 'Ver resultados' : 'Siguiente' }}
          <ArrowRight :size="16" />
        </button>
      </template>
    </section>
  </main>
  <div v-if="exitPrompt" class="overlay">
    <section class="modal compact" role="alertdialog" aria-label="Salir de la sesión">
      <h2>¿Salir de la sesión?</h2>
      <p class="muted">Se perderán las respuestas de este intento.</p>
      <div class="action-row">
        <button class="secondary" @click="$emit('exit')">Salir</button>
        <button class="primary" @click="exitPrompt = false">Continuar sesión</button>
      </div>
    </section>
  </div>
</template>
