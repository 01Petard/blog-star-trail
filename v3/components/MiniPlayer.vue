<!--
[INPUT]: 接收曲目、滚动位置与沉浸状态。
[OUTPUT]: 播放条默认收起并固定在视口，取消固定后可自动隐藏。
[POS]: App.vue 挂载此组件。组件维护音频与面板状态。
[PROTOCOL]: Update this header on change, then check AGENTS.md
-->
<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps({
  src: { type: String, required: true },
  title: { type: String, default: '背景音乐' },
  tracks: { type: Array, default: () => [] },
  docked: { type: Boolean, default: false },
  suppressed: { type: Boolean, default: false },
})
const expanded = ref(false)
const needsPlay = ref(false)
watch(expanded, handleResize, { flush: 'post' })
const visible = ref(true)
const playerRef = ref(null)
const pinned = ref(true)
const dragging = ref(false)
const position = ref(null)
const audioRef = ref(null)
const isPlaying = ref(false)
const pending = ref(false)
const muted = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const volume = ref(0.5)
const error = ref('')
const playbackModes = [
  { id: 'list', label: '列表播放', icon: 'i-lucide-list-music' },
  { id: 'single', label: '单曲循环', icon: 'i-lucide-repeat-1' },
  { id: 'random', label: '随机播放', icon: 'i-lucide-shuffle' },
]
const modeIndex = ref(0)
const trackIndex = ref(0)
const tracks = computed(() => props.tracks.length ? props.tracks : [{ src: props.src, title: props.title }])
const currentTrack = computed(() => tracks.value[trackIndex.value] || tracks.value[0])
const playbackMode = computed(() => playbackModes[modeIndex.value])
const nextMode = computed(() => playbackModes[(modeIndex.value + 1) % playbackModes.length])
const progress = computed(() => duration.value ? currentTime.value / duration.value * 100 : 0)
const canSeek = computed(() => duration.value > 0)

const playerPosition = computed(() => position.value
  ? { left: `${position.value.x}px`, top: `${position.value.y}px`, right: 'auto', bottom: 'auto' }
  : {})
let userPaused = false
let autoplayStarting = false
let removeEnableAudio
let scrollFrame = 0
let hidePlayerTimer = 0
let lastScrollY = 0
let dragStart

function holdPlayer() {
  window.clearTimeout(hidePlayerTimer)
  hidePlayerTimer = 0
}

function releasePlayer() {
  if (props.docked && !props.suppressed && visible.value && !pinned.value && !dragging.value && !hidePlayerTimer) {
    hidePlayerTimer = window.setTimeout(() => {
      hidePlayerTimer = 0
      if (!pinned.value && !dragging.value && !playerRef.value?.contains(document.activeElement) && !playerRef.value?.matches(':hover'))
        visible.value = false
    }, 1600)
  }
}

watch(() => [props.suppressed, props.docked], ([suppressed, docked]) => {
  holdPlayer()
  if (!suppressed && docked)
    releasePlayer()
  else if (!suppressed)
    visible.value = true
})

function revealPlayer() {
  if (props.suppressed)
    return
  holdPlayer()
  visible.value = true
  releasePlayer()
}

function handlePointerMove(event) {
  if (event.pointerType !== 'mouse' || props.suppressed || visible.value)
    return
  // 隐藏时保留布局尺寸，通过鼠标坐标唤回播放器，不用透明遮罩拦截页面操作。
  const rect = playerRef.value.getBoundingClientRect()
  if (event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom)
    revealPlayer()
}

function togglePinned() {
  pinned.value = !pinned.value
  visible.value = true
  holdPlayer()
  if (!pinned.value)
    releasePlayer()
}

function hidePlayer() {
  holdPlayer()
  visible.value = false
}

function constrainPosition(x, y) {
  const rect = playerRef.value.getBoundingClientRect()
  position.value = {
    x: Math.max(8, Math.min(x, window.innerWidth - rect.width - 8)),
    y: Math.max(8, Math.min(y, window.innerHeight - rect.height - 8)),
  }
}

function startDrag(event) {
  if (event.button !== 0 || event.target.closest('button, input, a, label'))
    return
  const rect = playerRef.value.getBoundingClientRect()
  dragStart = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top }
  dragging.value = true
  holdPlayer()
  playerRef.value.setPointerCapture(event.pointerId)
  event.preventDefault()
}

function moveDrag(event) {
  if (!dragging.value || event.pointerId !== dragStart.pointerId)
    return
  constrainPosition(dragStart.left + event.clientX - dragStart.x, dragStart.top + event.clientY - dragStart.y)
}

function endDrag(event) {
  if (!dragging.value || event.pointerId !== dragStart.pointerId)
    return
  dragging.value = false
  if (playerRef.value.hasPointerCapture(event.pointerId))
    playerRef.value.releasePointerCapture(event.pointerId)
  dragStart = null
  releasePlayer()
}

function handleResize() {
  if (position.value)
    constrainPosition(position.value.x, position.value.y)
}

function handlePageScroll() {
  cancelAnimationFrame(scrollFrame)
  scrollFrame = requestAnimationFrame(() => {
    const y = Math.max(window.scrollY, 0)
    const delta = y - lastScrollY
    lastScrollY = y
    if (props.suppressed)
      return
    if (delta > 2) {
      releasePlayer()
    }
    else if (delta < -2) {
      revealPlayer()
    }
  })
}

async function startAutoplay() {
  const audio = audioRef.value
  if (!audio || userPaused || pending.value || autoplayStarting || !audio.paused)
    return
  autoplayStarting = true
  audio.volume = volume.value
  try {
    audio.muted = false
    muted.value = false
    await audio.play()
    removeEnableAudio?.()
  }
  catch (cause) {
    if (cause.name === 'NotAllowedError') {
      // 延续老组件的静音自动播放兜底，首次真实交互后再开启声音。
      audio.muted = true
      muted.value = true
      try {
        await audio.play()
      }
      catch {
        needsPlay.value = true
      }
    }
    else {
      error.value = '音乐暂时无法播放，请点击播放重试。'
    }
  }
  finally {
    autoplayStarting = false
  }
}

async function enableAudio(event) {
  // 音乐控件由自己的点击处理，避免首次点击暂停时又被全局恢复播放。
  if (userPaused || event.target.closest?.('.music-block'))
    return
  const audio = audioRef.value
  audio.muted = false
  muted.value = false
  try {
    await audio.play()
    error.value = ''
    removeEnableAudio?.()
  }
  catch {
    // 若该交互没有解锁浏览器策略，保留监听以便下一次真实交互重试。
    audio.muted = true
    muted.value = true
  }
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0)
    return '00:00'
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

async function togglePlay() {
  const audio = audioRef.value
  if (!audio || pending.value)
    return
  removeEnableAudio?.()
  if (!audio.paused) {
    userPaused = true
    audio.pause()
    return
  }
  pending.value = true
  userPaused = false
  audio.muted = false
  muted.value = false
  error.value = ''
  try {
    if (audio.ended) {
      if (playbackMode.value.id === 'list')
        trackIndex.value = 0
      await nextTick()
      audio.currentTime = 0
      syncTime()
    }
    // 出错后允许通过同一个播放按钮重新加载并重试。
    if (audio.error)
      audio.load()
    await audio.play()
  }
  catch {
    error.value = '音乐暂时无法播放，请点击播放重试。'
  }
  finally {
    pending.value = false
  }
}

function cyclePlaybackMode() {
  modeIndex.value = (modeIndex.value + 1) % playbackModes.length
}

async function handleEnded() {
  const audio = audioRef.value
  isPlaying.value = false
  syncTime()
  if (playbackMode.value.id === 'list' && trackIndex.value >= tracks.value.length - 1) {
    // 列表结束后阻止 canplay 和全局音频解锁监听再次自动播放。
    userPaused = true
    removeEnableAudio?.()
    return
  }
  const previousIndex = trackIndex.value
  if (playbackMode.value.id === 'random' && tracks.value.length > 1) {
    const candidate = Math.floor(Math.random() * (tracks.value.length - 1))
    trackIndex.value = candidate >= previousIndex ? candidate + 1 : candidate
  }
  else if (playbackMode.value.id === 'list') {
    trackIndex.value++
  }
  currentTime.value = 0
  if (trackIndex.value !== previousIndex)
    duration.value = 0
  pending.value = true
  try {
    await nextTick()
    audio.currentTime = 0
    await audio.play()
    error.value = ''
  }
  catch {
    error.value = '音乐暂时无法播放，请点击播放重试。'
  }
  finally {
    pending.value = false
  }
}

function syncTime() {
  const audio = audioRef.value
  if (!audio)
    return
  currentTime.value = audio.currentTime
  duration.value = Number.isFinite(audio.duration) ? audio.duration : 0
}

function seek(event) {
  if (canSeek.value) {
    audioRef.value.currentTime = duration.value * Number(event.target.value) / 100
    syncTime()
  }
}

function restart() {
  if (canSeek.value) {
    audioRef.value.currentTime = 0
    syncTime()
  }
}

function toggleMute() {
  removeEnableAudio?.()
  audioRef.value.muted = !audioRef.value.muted
  muted.value = audioRef.value.muted
}

function updateVolume(event) {
  volume.value = Number(event.target.value)
  audioRef.value.volume = volume.value
}

onMounted(() => {
  audioRef.value.volume = volume.value
  lastScrollY = Math.max(window.scrollY, 0)
  window.addEventListener('scroll', handlePageScroll, { passive: true })
  window.addEventListener('resize', handleResize)
  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  document.addEventListener('pointerdown', enableAudio)
  document.addEventListener('keydown', enableAudio)
  removeEnableAudio = () => {
    document.removeEventListener('pointerdown', enableAudio)
    document.removeEventListener('keydown', enableAudio)
  }
  startAutoplay()
  releasePlayer()
})
onUnmounted(() => {
  cancelAnimationFrame(scrollFrame)
  holdPlayer()
  window.removeEventListener('scroll', handlePageScroll)
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('pointermove', handlePointerMove)
  removeEnableAudio?.()
  audioRef.value?.pause()
})
</script>

<template>
  <div ref="playerRef" :inert="!visible || suppressed" :aria-hidden="!visible || suppressed" class="music-block" :class="{ 'is-compact': !expanded, 'is-dragging': dragging, 'is-hidden': !visible || suppressed }" :style="playerPosition" @keydown.esc="expanded = false" @pointerenter="holdPlayer" @pointerleave="releasePlayer" @focusin="holdPlayer" @focusout="releasePlayer" @pointerdown="startDrag" @pointermove="moveDrag" @pointerup="endDrag" @pointercancel="endDrag" @lostpointercapture="endDrag">
    <div class="music-player liquid-glass" role="group" aria-label="背景音乐播放器">
      <img class="album-art" :src="currentTrack.cover || '/v3/img/music_cover.jpg'" alt="" width="32" height="32" draggable="false">
      <div class="track-name">
        <strong>{{ currentTrack.title }}</strong><span>{{ muted && isPlaying ? '静音播放' : needsPlay ? '点击播放' : currentTrack.artist || 'RADWIMPS' }}</span>
      </div>
      <div class="transport">
        <button v-show="expanded" class="restart-button" :disabled="!canSeek" aria-label="从头重播" @click="restart">
          <i class="i-lucide-rotate-ccw" aria-hidden="true" />
        </button>
        <button class="play-button" :disabled="pending" :aria-pressed="isPlaying" :aria-label="`${isPlaying ? '暂停' : '播放'}${currentTrack.title}`" @click="togglePlay">
          <i :class="pending ? 'i-lucide-loader-circle' : isPlaying ? 'i-lucide-pause' : 'i-lucide-play'" aria-hidden="true" />
        </button>
        <button v-show="expanded" class="pin-button" :class="{ 'is-pinned': pinned }" :aria-pressed="pinned" :aria-label="pinned ? '恢复自动隐藏' : '固定显示播放器'" :title="pinned ? '恢复自动隐藏' : '固定显示播放器'" @click="togglePinned">
          <i :class="pinned ? 'i-lucide-pin-off' : 'i-lucide-pin'" aria-hidden="true" />
        </button>
        <button class="expand-button" :aria-expanded="expanded" :aria-label="expanded ? '收起播放器' : '展开播放器'" @click="expanded = !expanded">
          <i :class="expanded ? 'i-lucide-chevron-down' : 'i-lucide-chevron-up'" aria-hidden="true" />
        </button>
      </div>
      <div v-show="expanded" class="track-progress">
        <input type="range" min="0" max="100" step="0.1" :value="progress" :disabled="!canSeek" aria-label="播放进度" :style="{ '--fill': `${progress}%` }" :aria-valuetext="`${formatTime(currentTime)} / ${formatTime(duration)}`" @input="seek">
        <span>{{ formatTime(currentTime) }}</span><span>{{ formatTime(duration) }}</span>
      </div>
      <div v-show="expanded" class="player-options">
        <button type="button" class="playback-mode" :aria-label="`播放模式，当前${playbackMode.label}，切换为${nextMode.label}`" :title="`点击切换为${nextMode.label}`" @click="cyclePlaybackMode">
          <i :class="playbackMode.icon" aria-hidden="true" /><span>播放模式</span><strong aria-live="polite">{{ playbackMode.label }}</strong>
        </button>
        <button type="button" class="hide-button" aria-label="隐藏播放器" title="隐藏播放器，上滑或悬浮原位置可重新显示" @click="hidePlayer">
          <i class="i-lucide-eye-off" aria-hidden="true" /><span>隐藏</span>
        </button>
      </div>
      <div v-show="expanded" class="volume-control">
        <button :aria-pressed="muted" :aria-label="muted ? '取消静音' : '静音'" @click="toggleMute">
          <i :class="muted ? 'i-lucide-volume-x' : 'i-lucide-volume-2'" aria-hidden="true" />
        </button><input :value="volume" type="range" min="0" max="1" step="0.01" aria-label="音量" :style="{ '--fill': `${volume * 100}%` }" @input="updateVolume">
      </div>
    </div>
    <p v-if="error" class="music-error" role="status">
      {{ error }}
    </p>
    <audio ref="audioRef" :src="currentTrack.src" preload="metadata" autoplay :loop="playbackMode.id === 'single'" @ended="handleEnded" @loadedmetadata="syncTime" @canplay="startAutoplay" @durationchange="syncTime" @timeupdate="syncTime" @play="isPlaying = true; needsPlay = false" @pause="isPlaying = false" @error="error = '音乐文件未能加载，请点击播放重试。'" />
  </div>
</template>

<style scoped>
.music-block {
  position: fixed;
  z-index: 40;
  right: max(24px, env(safe-area-inset-right));
  bottom: max(24px, env(safe-area-inset-bottom));
  width: min(420px, 42vw);
  transition:
    opacity 260ms,
    visibility 0s;
}
.music-block.is-compact {
  width: min(250px, calc(100vw - 116px));
}
.music-block.is-hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition:
    opacity 260ms,
    visibility 0s 260ms;
}
.music-player {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr) auto;
  gap: 10px 14px;
  align-items: center;
  padding: 18px 22px 12px;
  cursor: grab;
  touch-action: none;
  border-radius: 24px;
  background: #0c1b39db;
  border-color: #b9d7ff52;
  box-shadow: 0 8px 24px #000e2836;
  -webkit-backdrop-filter: blur(18px) saturate(1.35);
  backdrop-filter: blur(18px) saturate(1.35);
}
.is-compact .music-player {
  grid-template-columns: 38px minmax(0, 1fr) auto;
  column-gap: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  background: #0c1b39a8;
  border-color: #b9d7ff45;
  box-shadow: none;
}
.is-dragging .music-player {
  cursor: grabbing;
  user-select: none;
}
.music-player button,
.music-player input {
  touch-action: manipulation;
}
.music-player button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  font-size: 18px;
  transition: background-color 160ms;
}
.music-player .play-button,
.music-player .pin-button {
  background: #c8ddff21;
  border: 1px solid #d1e8ff61;
}
.music-player button:hover,
.music-player .is-pinned {
  background: #badbff3b;
}
.album-art {
  width: 100%;
  height: auto;
  aspect-ratio: 1;
  border-radius: 9px;
  object-fit: cover;
}
.track-name {
  min-width: 0;
}
.track-name strong,
.track-name span {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.track-name strong {
  font-size: 17px;
}
.track-name span {
  color: #d2def3;
  font-size: 12px;
}
.is-compact .track-name strong {
  font-size: 14px;
}
.is-compact .track-name span {
  display: none;
}
.transport,
.volume-control,
.player-options {
  display: flex;
  align-items: center;
  gap: 6px;
}
.music-block:not(.is-compact) .transport {
  grid-column: 3;
  grid-row: 3;
}
.pin-button {
  position: absolute;
  top: 22px;
  right: 22px;
}
.track-progress {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  color: #d9e7ff;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.music-player input {
  min-width: 0;
  margin: 0;
  height: 22px;
  cursor: pointer;
  appearance: none;
  background: linear-gradient(to right, white var(--fill), #e7f5ff61 var(--fill)) center / 100% 3px no-repeat;
  accent-color: white;
}
.music-player input::-webkit-slider-thumb {
  appearance: none;
  width: 10px;
  height: 10px;
  background: white;
  border-radius: 50%;
}
.music-player input::-moz-range-thumb {
  width: 10px;
  height: 10px;
  background: white;
  border: none;
  border-radius: 50%;
}
.track-progress input {
  width: 100%;
}
.volume-control {
  grid-column: 1 / 3;
  grid-row: 3;
  gap: 4px;
}
.volume-control input {
  width: 55%;
}
.player-options {
  grid-column: 1 / -1;
  grid-row: 4;
  justify-content: space-between;
  border-top: 1px solid #b9d7ff38;
  padding-top: 4px;
}
.player-options button {
  width: auto;
  height: 32px;
  border-radius: 8px;
  gap: 6px;
  padding-inline: 6px;
  color: #dbe8ff;
  font-size: 12px;
}
.player-options i {
  font-size: 16px;
}
.music-error {
  padding: 6px 8px;
  border-radius: 8px;
  font-size: 12px;
  background: #18243df2;
  color: #ffdad5;
}
@media (min-width: 960px) and (min-aspect-ratio: 1/1) {
  .music-block:not(.is-compact) {
    width: 348px;
  }
  .music-block.is-compact {
    width: 238px;
  }
  .is-compact .music-player {
    grid-template-columns: 31px minmax(0, 1fr) auto;
    padding: 5px 8px 5px 10px;
  }
  .is-compact .music-player button {
    width: 32px;
    height: 32px;
  }
  .music-player {
    padding: 14px 16px 8px;
    gap: 6px 12px;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    border-radius: 18px;
  }
  .pin-button {
    top: 18px;
    right: 16px;
  }
}
@media (max-width: 850px) {
  .music-player {
    padding: 12px 14px 8px;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    column-gap: 8px;
  }
  .music-block {
    width: min(340px, 46vw);
  }
}
@media (max-aspect-ratio: 4/5), (max-width: 650px) {
  .music-block {
    width: min(340px, 90vw);
  }
  .music-block,
  .music-block.is-compact {
    right: auto;
    left: var(--gutter);
    bottom: max(18px, env(safe-area-inset-bottom));
  }
  .music-player button {
    min-height: 38px;
  }
  .is-compact .music-player {
    padding: 6px 8px;
    column-gap: 6px;
  }
}
@media (max-height: 520px) {
  .music-block:not(.is-compact) {
    left: auto;
    right: 12px;
    width: min(340px, 52vw);
    bottom: 10px;
  }
  .music-player {
    gap: 3px 8px;
  }
}
</style>
