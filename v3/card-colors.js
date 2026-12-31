/**
 * [INPUT]: 读取 data.js 中的项目与博客图标名。
 * [OUTPUT]: 导出图标色板和按名称索引的 CSS 变量。
 * [POS]: ProjectCard.vue 为精选图标使用固定色相，其余按顺序分配。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { blogs, categories } from '@v3/data'

const featuredHues = { WY: 343, KK: 107, GL: 254, TF: 31, CP: 212, RT: 327 }

const iconNames = [
  ...categories.flatMap(category => category.projects.map(project => project.icon)),
  ...blogs.map(blog => blog.icon),
]

// 黄金角分散相邻色位的色相，深浅与饱和度分层，保持深色界面中的辨识度。
export const cardPalette = Array.from({ length: 256 }, (_, index) => {
  const hue = featuredHues[iconNames[index]] ?? ((338 + index * 137.507764) % 360).toFixed(2)
  const saturation = 60 + (index % 4) * 5
  const lightness = 55 + (Math.floor(index / 4) % 3) * 4
  return {
    '--mark-tone': `${hue} ${saturation}% ${lightness}%`,
    '--mark-ink': `hsl(${hue} ${saturation}% 80%)`,
    '--mark-accent': `hsl(${hue} ${saturation}% 72%)`,
  }
})

export const cardColors = Object.fromEntries(
  [...new Set(iconNames)].map((icon, index) => [icon, cardPalette[index]]),
)
