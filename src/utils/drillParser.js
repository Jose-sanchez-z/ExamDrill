export const modes = {
  quiz: {
    name: 'Quiz',
    badge: 'Quiz',
    noun: 'preguntas',
    description: 'Elige la respuesta correcta entre varias opciones.',
  },
  flashcards: {
    name: 'Flashcards',
    badge: 'Flashcards',
    noun: 'tarjetas',
    description: 'Recuerda el concepto antes de voltear la tarjeta.',
  },
  true_false: {
    name: 'V / F',
    badge: 'Verdadero / Falso',
    noun: 'afirmaciones',
    description: 'Decide si cada afirmación es verdadera o falsa.',
  },
  oral_defense: {
    name: 'Sustentación',
    badge: 'Sustentación oral',
    noun: 'preguntas',
    description: 'Explica tu respuesta en voz alta y compara las ideas clave.',
  },
}

export function itemCount(mode, count) {
  const noun = modes[mode].noun
  const singular = { preguntas: 'pregunta', afirmaciones: 'afirmación', tarjetas: 'tarjeta' }
  return count + ' ' + (count === 1 ? singular[noun] : noun)
}

export const examples = {
  quiz: '# Fundamentos de programación\n### ¿Qué estructura repite instrucciones mientras se cumple una condición?\n- [ ] Una constante\n- [x] Un bucle\n- [ ] Una clase\n- [ ] Una excepción\n> Explicación: Un bucle repite un bloque de instrucciones.',
  flashcards:
    '# Conceptos de biología\n### ¿Qué es la mitosis?\n> Reverso: División celular que produce dos células hijas genéticamente idénticas.\n- Tip: Recuerda el número de células resultantes.',
  true_false:
    '# Lógica y razonamiento\n### Una proposición y su negación pueden ser verdaderas simultáneamente en lógica clásica.\n- [ ] Verdadero\n- [x] Falso\n> Explicación: El principio de no contradicción impide que ambas sean verdaderas.',
  oral_defense:
    '# Arquitectura de software\n### Explica la separación de responsabilidades.\n- Claves: módulos, responsabilidad, mantenimiento\n> Respuesta modelo: Dividir el sistema en módulos con una responsabilidad definida facilita su mantenimiento.',
}

export function promptFor(mode) {
  return (
    'Pregúntame qué tema y cuántos ítems quiero estudiar. Después genera un mazo de ' +
    modes[mode].badge +
    ' en español. Devuelve solo Markdown, sin envolver el mazo en un bloque de código. Usa un encabezado # para el título y ### para cada ítem. Sigue exactamente este formato para cada ítem' +
    (['quiz', 'true_false'].includes(mode) ? ' y marca solo una respuesta correcta' : '') +
    '.\n\n' +
    examples[mode]
  )
}

// Recognize structural markers only outside fenced code.
export function parseDrill(markdown, mode) {
  let title = '',
    fields,
    current,
    fence = '',
    skipped = 0
  const items = []
  function finish() {
    if (!fields) return
    const entry = { id: 'q' + (items.length + 1), prompt: fields.prompt.trim() }
    const options = fields.options.map((option) => option.text.trim())
    const correct = fields.options.findIndex((option) => option.checked)
    let valid
    if (mode === 'flashcards') {
      Object.assign(entry, { answer: fields.answer.trim(), tip: fields.tip.trim() })
      valid = entry.answer
    } else if (mode === 'oral_defense') {
      Object.assign(entry, {
        model: fields.model.trim(),
        keys: [
          ...new Set(
            fields.keys
              .split(',')
              .map((k) => k.trim())
              .filter(Boolean),
          ),
        ],
      })
      valid = entry.model && entry.keys.length
    } else {
      Object.assign(entry, { options, correct, explanation: fields.explanation.trim() })
      valid =
        options.length >= 2 &&
        options.every(Boolean) &&
        fields.options.filter((o) => o.checked).length === 1 &&
        entry.explanation
      if (mode === 'true_false')
        valid &&=
          options.length === 2 &&
          options
            .map((o) => o.toLowerCase())
            .sort()
            .join() === 'falso,verdadero'
    }
    if (entry.prompt && valid) items.push(entry)
    else skipped++
  }
  let source = markdown.trim().replace(/\r\n?/g, '\n')
  const wrapped = source.match(/^`{3,}(?:markdown|md)?\s*\n([\s\S]*)\n`{3,}$/i)
  if (wrapped) source = wrapped[1]
  for (const line of source.split('\n')) {
    const mark = line.trim().match(/^(`{3,}|~{3,})/)
    const literal = !!fence || !!mark
    if (mark && !fence) fence = mark[1]
    else if (fence && line.trim().startsWith(fence) && line.trim().replaceAll(fence[0], '') === '')
      fence = ''
    if (!literal && /^#\s+/.test(line) && !fields) {
      title = line.slice(2).trim()
      continue
    }
    if (!literal && /^###\s+/.test(line)) {
      finish()
      fields = {
        prompt: line.replace(/^###\s+/, ''),
        options: [],
        explanation: '',
        answer: '',
        tip: '',
        keys: '',
        model: '',
      }
      current = 'prompt'
      continue
    }
    if (!fields) continue
    const option = !literal && line.match(/^\s*-\s+\[([ xX])\]\s+(.+)/)
    const field =
      !literal &&
      line.match(/^\s*[>-]\s*(Explicación|Reverso|Tip|Claves|Respuesta modelo)\s*:\s*(.*)/i)
    if (option) {
      fields.options.push({ checked: option[1].toLowerCase() === 'x', text: option[2] })
      current = 'option'
    } else if (field) {
      current = {
        explicación: 'explanation',
        reverso: 'answer',
        tip: 'tip',
        claves: 'keys',
        'respuesta modelo': 'model',
      }[field[1].toLowerCase()]
      fields[current] = field[2]
    } else if (current === 'option') fields.options.at(-1).text += '\n' + line
    else fields[current] += '\n' + line
  }
  finish()
  return { title, mode, items, skipped }
}

export const normalize = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
export function oralCoverage(response, keys) {
  const words = ' ' + normalize(response) + ' '
  const hits = keys.filter((key) => words.includes(' ' + normalize(key) + ' '))
  return { hits, score: hits.length / keys.length }
}
