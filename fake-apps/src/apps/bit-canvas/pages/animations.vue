<template>
  <section class="animations-page">
    <header class="page-header"><h1>Frame Animation</h1><p>Create multi-frame pixel animation</p></header>
    <div class="animation-editor">
      <div class="frame-preview">
        <canvas ref="canvasRef" height="128" width="128" />
        <div class="playback-controls">
          <button @click="playAnimation">▶</button>
          <button @click="stopAnimation">⏸</button>
          <label>Frame Rate: <input v-model.number="fps" max="24" min="1" type="range"> <span>{{ fps }}fps</span></label>
        </div>
      </div>
      <div class="frames-strip">
        <div
          v-for="(frame, i) in frames"
          :key="i"
          class="frame-thumb"
          :class="{ active: currentFrame === i }"
          @click="selectFrame(i)"
        >
          <span class="frame-num">{{ i + 1 }}</span>
        </div>
        <button class="add-frame-btn" @click="addFrame">+</button>
      </div>
    </div>
  </section>
</template>

<script setup>
  const canvasRef = ref(null)
  const fps = ref(8)
  const currentFrame = ref(0)
  const frames = ref([{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }])
  let playing = false
  let playInterval = null
  function selectFrame (i) {
    currentFrame.value = i
  }
  function addFrame () {
    frames.value.push({ id: Date.now() })
  }
  function playAnimation () {
    if (playing) return
    playing = true
    let idx = 0
    playInterval = setInterval(() => {
      idx = (idx + 1) % frames.value.length
      currentFrame.value = idx
    }, 1000 / fps.value)
  }
  function stopAnimation () {
    playing = false
    if (playInterval) clearInterval(playInterval)
  }
</script>

<style scoped>
.animations-page { --bg: #111; --card: rgba(30,30,30,0.9); --accent: #00ff88; --text: #e0e0e0; --text2: #888; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.animation-editor { display: grid; gap: 16px; }
.frame-preview { border-radius: 14px; background: var(--card); border: 1px solid rgba(0,255,136,0.1); padding: 16px; text-align: center; }
canvas { border: 2px solid #333; border-radius: 8px; background: #000; image-rendering: pixelated; }
.playback-controls { display: flex; gap: 10px; align-items: center; justify-content: center; margin-top: 12px; }
.playback-controls button { padding: 8px 16px; border-radius: 8px; background: var(--accent); border: none; color: #000; font-size: 16px; cursor: pointer; font-weight: 700; }
.playback-controls label { font-size: 12px; color: var(--text2); display: flex; align-items: center; gap: 4px; }
.frames-strip { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 8px; }
.frame-thumb { width: 48px; height: 48px; border-radius: 8px; background: #222; border: 2px solid #333; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 14px; color: var(--text2); flex-shrink: 0; }
.frame-thumb.active { border-color: var(--accent); }
.add-frame-btn { width: 48px; height: 48px; border-radius: 8px; background: rgba(0,255,136,0.1); border: 2px dashed rgba(0,255,136,0.3); color: var(--accent); font-size: 24px; cursor: pointer; flex-shrink: 0; }
</style>
