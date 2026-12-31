/**
 * [INPUT]: 引用头像、共享音乐与播放器封面。
 * [OUTPUT]: 提供头像、曲目和星空效果配置。
 * [POS]: 为 3.0 页面与星空渲染提供配置。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
export const siteConfig = Object.freeze({
  profile: Object.freeze({
    // 切换为 'anya' 即可使用另一张头像，保留老博客的两份素材。
    avatar: 'shiki',
    avatars: Object.freeze({
      // 两仪式
      shiki: 'https://cdn.jsdelivr.net/gh/01Petard/imageURL@main/img/202503221816953.png',
      // 阿尼娅·容格
      anya: 'https://cdn.jsdelivr.net/gh/01Petard/imageURL@main/img/202601151736130.jpg',
    }),
  }),
  music: Object.freeze({
    tracks: Object.freeze([
      Object.freeze({ src: '/shared/audio/mengdenglong.mp3', title: '夢燈籠', artist: 'RADWIMPS', cover: '/v3/img/music_cover.jpg' }),
    ]),
  }),
  effects: Object.freeze({
    comet: true,
    sky: Object.freeze({
      seed: 92817,
      // 相机和自转轴的角度以度为单位，轴心位置为容器比例。
      cameraYaw: 0,
      cameraPitch: 50,
      cameraRoll: -12,
      mobileCameraYaw: 53.68,
      mobileCameraPitch: 34.06,
      mobileCameraRoll: -4,
      axisAzimuth: 9.72344,
      axisAltitude: 58.24727,
      // 轴心落在容器右上角，仅露出向左下展开的四分之一穹顶；保留等距广角透视。
      axisCenterX: 1,
      axisCenterY: 0,
      horizontalFov: 126,
      verticalFov: 118,
      desktopVisibleTrails: 520,
      desktopPoleTrails: 88,
      mobilePoleTrails: 38,
      poleSpread: 0.18,
      mobileVisibleTrails: 345,
      // 弧段长度以弧度为单位，轨道周期以秒为单位。
      minArc: 0.09,
      maxArc: 0.265,
      minLineWidth: 0.95,
      maxLineWidth: 1.75,
      orbitPeriod: 600,
      // 屏幕中的环绕方向：-1 为顺时针，1 为逆时针。
      orbitDirection: -1,
      // 按首屏高度设置底部淡出范围，末端星轨完全透明。
      trailFadeStart: 0.36,
      trailFadeEnd: 0.78,
      desktopStars: 70,
      mobileStars: 36,
      textAttenuation: 0.35,
      textPadding: 24,
      maxDpr: 2,
      mobileMaxDpr: 1.5,
      desktopFps: 30,
      mobileFps: 24,
      cometX: 0.498,
      cometY: 0.63,
      mobileCometX: 0.29,
      mobileCometY: 0.345,
      cometTailLength: 0.47,
      mobileCometTailLength: 1.04,
      // Canvas 尾部角度为弧度；负值使尾巴伸向右上。
      cometTailAngle: -0.575,
      mobileCometTailAngle: -0.79,
      cometTailCurve: -0.105,
      // 尺寸以参考图中约 650px 的尾长为基准，随实际尾长同比缩放。
      cometTailWidth: 40,
      cometHaloWidth: 90,
      cometPinkSeparation: 30,
      cometCoreLength: 90,
      cometCoreRadius: 1.35,
      cometGlowRadius: 24,
      cometShimmerPeriod: 3.1,
      cometSecondaryPeriod: 4.7,
      cometGlowPeriod: 5.4,
      cometTailFlowSpeed: 0.085,
    }),
  }),
})
