<script setup>
import { ListChecks, Copy, Scale, AudioLines } from 'lucide-vue-next'
defineProps({ mode: String, size: { type: Number, default: 15 } })
const icons = { quiz: ListChecks, flashcards: Copy, true_false: Scale, oral_defense: AudioLines }
</script>
<template><component :is="icons[mode]" :size="size" :stroke-width="1.8" /></template>
