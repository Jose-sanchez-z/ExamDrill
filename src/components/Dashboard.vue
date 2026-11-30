<script setup>
import { computed, ref } from 'vue'
import {
  Plus,
  Layers3,
  Activity,
  Trophy,
  Search,
  ArrowUpRight,
  CalendarDays,
  BookOpen,
  X,
  Zap,
  SearchX,
} from 'lucide-vue-next'
import ModeIcon from './ModeIcon.vue'
import { itemCount, modes, normalize } from '../utils/drillParser.js'
import { deckStats, mean } from '../utils/storage.js'
const props = defineProps({ state: Object })
defineEmits(['add', 'study'])
const search = ref(''),
  filter = ref('all')
const visible = computed(() =>
  props.state.decks.filter(
    (d) =>
      (filter.value === 'all' || d.mode === filter.value) &&
      normalize(d.title).includes(normalize(search.value)),
  ),
)
const stats = computed(() =>
  Object.fromEntries(props.state.decks.map((d) => [d.id, deckStats(d.id, props.state.attempts)])),
)
const best = computed(() =>
  props.state.attempts.length
    ? Math.max(...props.state.attempts.map((a) => mean(a.rows) * 5)).toFixed(2)
    : '—',
)
const date = (d) => new Date(d).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
function clearFilters() {
  search.value = ''
  filter.value = 'all'
}
</script>
<template>
  <section class="hero">
    <img class="terrain" src="/art/terrain.svg" alt="" />
    <div class="hero-copy">
      <div class="eyebrow">
        <Activity :size="14" />
        Entrenador cognitivo
      </div>
      <h1>
        Panel de estudio
        <span>.</span>
      </h1>
      <p>Entrena tu memoria y domina tus temas con repaso activo.</p>
    </div>
  </section>
  <div class="stats">
    <div class="stat">
      <div class="stat-icon mint"><Layers3 /></div>
      <div>
        <small>Mazos disponibles</small>
        <strong>{{ state.decks.length }}</strong>
      </div>
    </div>
    <div class="stat">
      <div class="stat-icon lilac"><Zap /></div>
      <div>
        <small>Sesiones completadas</small>
        <strong>{{ state.attempts.length }}</strong>
      </div>
    </div>
    <div class="stat">
      <div class="stat-icon gold"><Trophy /></div>
      <div>
        <small>Mejor calificación</small>
        <strong>
          {{ best }}
          <em>/ 5.00</em>
        </strong>
      </div>
    </div>
  </div>
  <section aria-labelledby="library">
    <div class="section-title">
      <div class="title-inline">
        <h2 id="library">Mis mazos</h2>
        <span class="count">{{ state.decks.length }}</span>
      </div>
      <button class="primary" @click="$emit('add')">
        <Plus :size="17" />
        Agregar mazo
      </button>
    </div>
    <div class="tools">
      <label class="search">
        <Search :size="16" />
        <input v-model="search" placeholder="Buscar mazo…" aria-label="Buscar mazo" />
        <button v-if="search" aria-label="Limpiar búsqueda" @click="search = ''">
          <X :size="14" />
        </button>
      </label>
      <div class="filters">
        <button
          v-for="[key, name] in [
            ['all', 'Todos'],
            ...Object.entries(modes).map(([k, v]) => [k, v.name]),
          ]"
          :key="key"
          :aria-pressed="filter === key"
          :class="{ active: filter === key }"
          @click="filter = key"
        >
          {{ name }}
        </button>
      </div>
    </div>
    <div class="deck-grid">
      <button
        v-for="deck in visible"
        :key="deck.id"
        class="deck"
        :class="deck.mode"
        @click="$emit('study', deck)"
      >
        <div class="deck-art">
          <img :src="'/art/' + deck.mode + '.svg'" alt="" />
          <span class="launch"><ArrowUpRight :size="15" /></span>
        </div>
        <div class="deck-body">
          <span class="badge">
            <ModeIcon :mode="deck.mode" :size="12" />
            {{ modes[deck.mode].badge }}
          </span>
          <h3>{{ deck.title }}</h3>
          <div class="meta">
            <BookOpen :size="13" />
            {{ itemCount(deck.mode, deck.items.length) }}
          </div>
        </div>
        <div class="deck-foot">
          <span :title="stats[deck.id].date ? 'Último repaso' : ''">
            <CalendarDays :size="13" />
            {{ stats[deck.id].date ? date(stats[deck.id].date) : 'Sin repasar' }}
          </span>
          <span title="Mejor nota">
            <Trophy :size="13" />
            {{ stats[deck.id].best?.toFixed(2) ?? '—' }}
          </span>
        </div>
      </button>
    </div>
    <div v-if="!visible.length" class="empty">
      <SearchX />
      <h3>Sin mazos para mostrar</h3>
      <button class="secondary" @click="clearFilters">Limpiar filtros</button>
    </div>
  </section>
</template>
