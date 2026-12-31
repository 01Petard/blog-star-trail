# v3/

> L2 | Parent: [../AGENTS.md](../AGENTS.md)

- `index.html` 提供页面、版本切换器挂载点和站点图标。
- `main.js` 挂载 Vue，加载共享切换器和样式。
- `App.vue` 渲染四个章节，控制项目展开、滚动、全屏和背景选择。
- `config.js` 定义头像、曲目与星轨参数。
- `data.js` 提供短句、精选和分类项目、博客和社交入口。
- `card-colors.js` 按图标名分配项目配色。
- `effects/sky.js` 绘制动态星轨，驱动双彗星并提供 Canvas 2D 回退。
- `effects/comets.js` 在局部画布用 WebGL 2 渲染彗核与连续彗尾。
- `components/StarTrails.vue` 同步画布生命周期与暂停状态。
- `components/ProjectCard.vue` 渲染项目描述、标签与外链。
- `components/CardIcon.vue` 为项目和博客绘制 SVG 图标。
- `components/MiniPlayer.vue` 默认固定播放条，允许拖动、收起与隐藏。
- `assets/css/main.css` 定义响应式布局、场景过渡与玻璃材质。
- `assets/MaShanZheng-OFL.txt` 保留手写字字体许可。
- `img/lake.webp` 为横屏首屏提供湖畔夜景。
- `img/lake-mobile.webp` 为竖屏首屏保留城市与湖面。
- `img/dusk.webp` 在正文底部铺设远山、湖面和云层。
- `img/dusk-mask.svg` 按原图坐标限定页尾人物轮廓。
- `img/dusk-poster.webp` 无损保留原画，横竖屏共用人物。
- `img/quote-hero.svg` 绘制首屏手写寄语。
- `img/music_cover.jpg` 提供播放器封面。
- `img/star.svg` 用作站点图标。
- `img/github.svg` 标记 GitHub 链接。
- `img/bilibili.svg` 标记 Bilibili 链接。

[PROTOCOL]: Update this header on change, then check AGENTS.md
