<script setup>
import { computed } from 'vue'
import { Trophy, RotateCcw, Home } from 'lucide-vue-next'
import { mean } from '../utils/storage.js'
import { oralCoverage } from '../utils/drillParser.js'
import RichText from './RichText.vue'
const props = defineProps({ attempt: Object, decks: Array })
defineEmits(['home', 'review'])
const grade = computed(() => mean(props.attempt.rows) * 5),
  missed = computed(() => props.attempt.rows.filter((r) => r.score < 1))
const detail = computed(() =>
  props.attempt.rows.map((r) => {
    const deck = props.decks.find((d) => d.id === r.deckId)
    return { ...r, deck, q: deck.items.find((i) => i.id === r.itemId) }
  }),
)
const groups = computed(() =>
  props.decks
    .map((d) => ({ name: d.title, rows: props.attempt.rows.filter((r) => r.deckId === d.id) }))
    .filter((g) => g.rows.length),
)
</script>
<template>
  <main class="session-shell results">
    <div class="page-heading">
      <div class="eyebrow">
        <Trophy :size="16" />
        Resultados
      </div>
      <h1>{{ attempt.exam ? 'Boletín del simulacro' : 'Sesión completada' }}</h1>
      <p>{{ attempt.title }} · {{ new Date(attempt.date).toLocaleDateString('es-CO') }}</p>
    </div>
    <section class="panel">
      <div class="grade">
        {{ grade.toFixed(2) }}
        <small>/ 5.00</small>
      </div>
      <strong>{{ grade >= 3 ? 'Aprobado' : 'Por reforzar' }}</strong>
      <p class="muted">
        {{ Math.round(((attempt.rows.length - missed.length) / attempt.rows.length) * 100) }}% de
        aciertos completos · {{ attempt.rows.length - missed.length }} de
        {{ attempt.rows.length }} preguntas
      </p>
      <p v-if="attempt.expired" class="notice">
        Tiempo agotado. Las preguntas pendientes cuentan como cero.
      </p>
      <div class="action-row">
        <button class="primary" @click="$emit('home')">
          <Home :size="16" />
          Volver al inicio
        </button>
        <button class="secondary" :disabled="!missed.length" @click="$emit('review', missed)">
          <RotateCcw :size="16" />
          Repasar solo las falladas
        </button>
      </div>
    </section>
    <section class="panel">
      <h2>Rendimiento por mazo</h2>
      <div v-for="g in groups" :key="g.name" class="breakdown">
        <div class="between">
          <b>{{ g.name }}</b>
          <span>{{ (mean(g.rows) * 5).toFixed(2) }} / 5.00</span>
        </div>
        <div class="progress-track"><div :style="{ width: mean(g.rows) * 100 + '%' }" /></div>
      </div>
    </section>
    <section class="panel">
      <h2>Revisión de respuestas</h2>
      <details v-for="(r, i) in detail" :key="i">
        <summary>
          <b>{{ i + 1 }}. {{ r.q.prompt.split('\n')[0] }}</b>
          <span :class="r.score === 1 ? 'hit' : 'miss'">{{ Math.round(r.score * 100) }}%</span>
        </summary>
        <small>Tu respuesta</small>
        <RichText :text="r.answer || 'Sin responder'" />
        <small>Respuesta esperada</small>
        <RichText :text="r.q.model ?? r.q.answer ?? r.q.options[r.q.correct]" />
        <RichText v-if="r.q.explanation" :text="r.q.explanation" />
        <div v-if="r.q.keys" class="key-list">
          <span
            v-for="k in r.q.keys"
            :key="k"
            :class="oralCoverage(r.answer, r.q.keys).hits.includes(k) ? 'hit' : 'miss'"
          >
            {{ k }}
          </span>
        </div>
      </details>
    </section>
  </main>
</template>
