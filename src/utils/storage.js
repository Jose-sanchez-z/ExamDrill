import localforage from 'localforage'
import { initialDecks } from '../data/seeds.js'
import { modes } from './drillParser.js'

const db = localforage.createInstance({
  name: 'ExamDrill',
  storeName: 'library',
  driver: localforage.INDEXEDDB,
})
export const fresh = () => ({
  version: 1,
  decks: initialDecks(),
  attempts: [],
  theme: 'dark',
  haptics: true,
})
export const load = async () => (await db.getItem('state')) ?? fresh()
export const save = (state) => db.setItem('state', JSON.parse(JSON.stringify(state)))
export const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
export const keyOf = (deckId, itemId) => JSON.stringify([deckId, itemId])
export const mean = (rows) =>
  rows.length ? rows.reduce((sum, row) => sum + row.score, 0) / rows.length : 0
export function failedQuestions(attempts) {
  const latest = new Map()
  for (const attempt of attempts)
    for (const row of attempt.rows) latest.set(keyOf(row.deckId, row.itemId), row)
  return [...latest.values()].filter((row) => row.score < 1)
}
export function deckStats(deckId, attempts) {
  const scores = attempts.flatMap((attempt) => {
    const rows = attempt.rows.filter((r) => r.deckId === deckId)
    return rows.length ? [{ date: attempt.date, grade: mean(rows) * 5 }] : []
  })
  return {
    date: scores.at(-1)?.date,
    best: scores.length ? Math.max(...scores.map((s) => s.grade)) : null,
  }
}

const string = (x) => typeof x === 'string' && !!x.trim()
function validItem(q, mode) {
  if (!q || !string(q.id) || !string(q.prompt)) return false
  if (mode === 'flashcards') return string(q.answer) && typeof q.tip === 'string'
  if (mode === 'oral_defense')
    return string(q.model) && Array.isArray(q.keys) && q.keys.length && q.keys.every(string)
  return (
    string(q.explanation) &&
    Array.isArray(q.options) &&
    q.options.length >= 2 &&
    q.options.every(string) &&
    Number.isInteger(q.correct) &&
    q.correct >= 0 &&
    q.correct < q.options.length &&
    (mode !== 'true_false' ||
      q.options
        .map((o) => o.toLowerCase())
        .sort()
        .join() === 'falso,verdadero')
  )
}
export function validateBackup(s) {
  const invalid = () => {
    throw new Error('El archivo no es un respaldo válido de ExamDrill.')
  }
  if (
    s?.version !== 1 ||
    !Array.isArray(s.decks) ||
    !Array.isArray(s.attempts) ||
    !['dark', 'light'].includes(s.theme) ||
    typeof s.haptics !== 'boolean'
  )
    invalid()
  const ids = new Set(),
    items = new Set()
  for (const d of s.decks) {
    if (
      !d ||
      !string(d.id) ||
      ids.has(d.id) ||
      !string(d.title) ||
      !Object.hasOwn(modes, d.mode) ||
      !Array.isArray(d.items) ||
      !d.items.length
    )
      invalid()
    ids.add(d.id)
    for (const q of d.items) {
      if (!validItem(q, d.mode) || items.has(keyOf(d.id, q.id))) invalid()
      items.add(keyOf(d.id, q.id))
    }
  }
  for (const a of s.attempts) {
    if (
      !a ||
      !string(a.id) ||
      !string(a.title) ||
      !Number.isFinite(Date.parse(a.date)) ||
      !Array.isArray(a.rows) ||
      !a.rows.length
    )
      invalid()
    for (const r of a.rows)
      if (
        !r ||
        !items.has(keyOf(r.deckId, r.itemId)) ||
        typeof r.answer !== 'string' ||
        !Number.isFinite(r.score) ||
        r.score < 0 ||
        r.score > 1
      )
        invalid()
  }
  return s
}
