<!--
 * [INPUT]: 接收彗星、暂停和沉浸状态。
 * [OUTPUT]: 分别挂载星轨和双彗星画布。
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
const cometLayer = ref(null)
let effect
onMounted(() => {
  effect = createSkyEffects(canvas.value, { comet: props.showComet, cometLayer: cometLayer.value })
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
  <canvas v-if="showComet" ref="cometLayer" class="sky-effects" aria-hidden="true" />
</template>
