<!--
[INPUT]: 接收分类项目和图标配色。
[OUTPUT]: 渲染带描述、标签和外链标记的项目入口。
[POS]: App.vue 区分精选与分类目录，CardIcon 绘制图标。
[PROTOCOL]: Update this header on change, then check AGENTS.md
-->
<script setup>
import { cardColors } from '@v3/card-colors'
import CardIcon from '@v3/components/CardIcon.vue'

defineProps({
  grouped: Boolean,
  project: { type: Object, required: true },
})
</script>

<template>
  <a class="project-card" :style="cardColors[project.icon]" :href="project.url" target="_blank" rel="noopener noreferrer">
    <CardIcon :name="project.icon" />
    <div class="project-copy">
      <component :is="grouped ? 'h4' : 'h3'">{{ project.name }}</component>
      <p>{{ project.description }}</p>
    </div>
    <i class="i-lucide-arrow-up-right" aria-hidden="true" />
    <div class="project-tags">
      <span v-for="tag in project.tags" :key="tag">{{ tag }}</span>
    </div>
    <span class="sr-only">在新标签页打开</span>
  </a>
</template>
