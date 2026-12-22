<!--
 * [INPUT]: 接收彗星、暂停和沉浸状态。
 * [OUTPUT]: 在画布上渲染星轨。
 * [POS]: 连接首页与 sky 特效引擎。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
-->
<script setup>
import { createSkyEffects } from '@v3/effects/sky'
import { onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps({
  showComet: { type: Boolean, default: true },
  paused: { type: Boolean, default: false },
  immersive: { type: Boolean, default: false },
})
const canvas = ref(null)
let effect
onMounted(() => {
  effect = createSkyEffects(canvas.value, { comet: props.showComet })
  effect.setPaused(props.paused)
  if (props.immersive)
    effect.setImmersive(true)
})
watch(() => props.paused, value => effect?.setPaused(value))
watch(() => props.immersive, value => effect?.setImmersive(value), { flush: 'post' })
onUnmounted(() => effect?.destroy())
</script>

<template>
  <canvas ref="canvas" class="sky-effects" aria-hidden="true" />
</template>
