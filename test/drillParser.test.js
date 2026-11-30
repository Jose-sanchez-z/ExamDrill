import test from 'node:test'
import assert from 'node:assert/strict'
import { examples, parseDrill, oralCoverage } from '../src/utils/drillParser.js'
import { initialDecks } from '../src/data/seeds.js'
import { deckStats, failedQuestions, fresh, validateBackup } from '../src/utils/storage.js'

for (const [mode, md] of Object.entries(examples)) {
  test('Importa ' + mode + ' con finales de línea Windows', () => {
    const deck = parseDrill(md.replaceAll('\n', '\r\n'), mode)
    assert.equal(deck.items.length, 1)
    assert.equal(deck.skipped, 0)
    assert.ok(deck.title)
  })
}
test('Conserva encabezados dentro de código e ignora preguntas incompletas', () => {
  const md =
    examples.quiz.replace('### ¿Qué', '### Lee este código\n```bash\n### comentario\n```\n¿Qué') +
    '\n### Incompleta\n- [ ] A'
  const d = parseDrill(md, 'quiz')
  assert.match(d.items[0].prompt, /### comentario/)
  assert.equal(d.skipped, 1)
  assert.equal(parseDrill(examples.quiz.replace('[ ]', '[x]'), 'quiz').items.length, 0)
})
test('La cobertura respeta los límites de palabra y normaliza tildes', () => {
  assert.deepEqual(
    oralCoverage('LOS MÓDULOS: ideas clave, hipertexto.', ['módulos', 'ideas clave', 'texto']),
    { hits: ['módulos', 'ideas clave'], score: 2 / 3 },
  )
})
test('Los mazos iniciales se pueden respaldar y restaurar', () => {
  assert.deepEqual(
    initialDecks().map((d) => d.items.length),
    [6, 5, 5, 4],
  )
  const state = fresh()
  assert.deepEqual(validateBackup(JSON.parse(JSON.stringify(state))), state)
  state.decks[0].items[0].correct = 12
  assert.throws(() => validateBackup(state))
})
test('Un repaso correcto resuelve el fallo y actualiza la mejor nota', () => {
  const attempts = [0, 1].map((score, i) => ({
    date: '2026-01-0' + (i + 1),
    rows: [{ deckId: 'a', itemId: 'q1', score }],
  }))
  assert.equal(failedQuestions(attempts.slice(0, 1)).length, 1)
  assert.equal(failedQuestions(attempts).length, 0)
  assert.deepEqual(deckStats('a', attempts), { date: '2026-01-02', best: 5 })
})
