<script setup>
import { computed } from 'vue'
import katex from 'katex'
const props = defineProps({ text: { type: String, default: '' } })
const parts = computed(() => {
  const result = []
  const pattern =
    /(?:`{3}|~{3})([^\n]*)\n([\s\S]*?)(?:`{3}|~{3})|\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$|`([^`\n]+)`/g
  let cursor = 0
  for (const match of props.text.matchAll(pattern)) {
    result.push({ text: props.text.slice(cursor, match.index) })
    if (match[2] !== undefined)
      result.push({ type: 'block', text: match[2].trimEnd(), lang: match[1].trim() })
    else if (match[5] !== undefined) result.push({ type: 'code', text: match[5] })
    else
      result.push({
        type: 'math',
        html: katex.renderToString(match[3] ?? match[4], {
          displayMode: !!match[3],
          throwOnError: false,
          trust: false,
        }),
      })
    cursor = match.index + match[0].length
  }
  return [...result, { text: props.text.slice(cursor) }]
})
</script>
<template>
  <div class="rich">
    <template v-for="(p, i) in parts" :key="i">
      <pre
        v-if="p.type === 'block'"
      ><small v-if="p.lang">{{ p.lang }}</small><code>{{ p.text }}</code></pre>
      <code v-else-if="p.type === 'code'">{{ p.text }}</code>
      <span v-else-if="p.type === 'math'" v-html="p.html" />
      <template v-else>{{ p.text }}</template>
    </template>
  </div>
</template>
