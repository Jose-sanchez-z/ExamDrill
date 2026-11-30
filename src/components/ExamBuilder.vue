<script setup>
import { ref, computed } from 'vue'
import { Timer, Play } from 'lucide-vue-next'
import ModeIcon from './ModeIcon.vue'
import { itemCount, modes } from '../utils/drillParser.js'
const props = defineProps({ decks: Array })
const emit = defineEmits(['begin'])
const selected = ref([]),
  count = ref(10),
  minutes = ref(10)
const chosen = computed(() => props.decks.filter((d) => selected.value.includes(d.id)))
const available = computed(() => chosen.value.reduce((n, d) => n + d.items.length, 0))
function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
function start() {
  const groups = shuffle(chosen.value).map((d) =>
    shuffle(d.items).map((item) => ({ deck: d, item })),
  )
  const entries = []
  while (groups.some((g) => g.length) && entries.length < (count.value || Infinity)) {
    for (const g of groups)
      if (g.length && entries.length < (count.value || Infinity)) entries.push(g.pop())
  }
  emit('begin', {
    title: 'Simulacro multi-mazo',
    entries: shuffle(entries),
    exam: true,
    minutes: minutes.value,
  })
}
</script>
<template>
  <div class="page-heading">
    <div class="eyebrow">
      <Timer :size="15" />
      Modo examen
    </div>
    <h1>Simulacro multi-mazo</h1>
    <p>Combina tus mazos en un examen y revisa los resultados al finalizar.</p>
  </div>
  <div class="split">
    <section class="panel">
      <h2>Selecciona tus mazos</h2>
      <p class="muted">Elige al menos dos para empezar.</p>
      <label class="pick" v-for="d in decks" :key="d.id" :class="d.mode">
        <input type="checkbox" :value="d.id" v-model="selected" />
        <span class="mode-tile"><ModeIcon :mode="d.mode" /></span>
        <span>
          <b>{{ d.title }}</b>
          <small>{{ itemCount(d.mode, d.items.length) }}</small>
        </span>
      </label>
    </section>
    <section class="panel">
      <h2>Configurar examen</h2>
      <label class="field-label">
        Cantidad de preguntas
        <select v-model="count">
          <option v-for="n in [10, 15, 20, 0]" :key="n" :value="n">{{ n || 'Todas' }}</option>
        </select>
      </label>
      <label class="field-label">
        Tiempo límite
        <select v-model="minutes">
          <option v-for="n in [0, 10, 20, 30]" :key="n" :value="n">
            {{ n ? n + ' min' : 'Sin límite' }}
          </option>
        </select>
      </label>
      <p class="notice">
        {{ chosen.length }} mazos · {{ Math.min(count || Infinity, available) }} preguntas
      </p>
      <p class="muted small">
        Las flashcards se responden por escrito con el texto del reverso. La nota mínima para
        aprobar es 3.00.
      </p>
      <button class="primary wide" :disabled="selected.length < 2" @click="start">
        <Play :size="16" />
        Iniciar simulacro
      </button>
    </section>
  </div>
</template>
