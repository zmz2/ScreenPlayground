<template>
  <section class="inspiration-board" :style="boardVars">
    <div class="board-header">
      <h3>Sketch Board</h3>
      <div class="mode-tabs">
        <button
          class="tab-btn"
          :class="{ active: currentMode === 'draw' }"
          type="button"
          @click="currentMode = 'draw'"
        >
          Draw
        </button>
        <button
          class="tab-btn"
          :class="{ active: currentMode === 'stamps' }"
          type="button"
          @click="currentMode = 'stamps'"
        >
          Sketches
        </button>
      </div>
    </div>

    <!-- Draw Mode -->
    <div v-if="currentMode === 'draw'" class="draw-panel">
      <div class="canvas-toolbar">
        <label class="brush-label">
          Brush Size
          <input
            v-model.number="brushSize"
            class="brush-slider"
            max="20"
            min="1"
            type="range"
          >
          <span class="brush-preview" :style="{ width: brushSize + 'px', height: brushSize + 'px' }" />
        </label>
        <label class="color-label">
          Color
          <input v-model="brushColor" class="color-picker" type="color">
        </label>
        <button class="clear-btn" type="button" @click="clearCanvas">Clear Canvas</button>
        <button class="save-btn" type="button" @click="saveDrawing">Save Sketch</button>
      </div>
      <div ref="canvasContainerRef" class="canvas-container">
        <canvas
          ref="canvasRef"
          class="drawing-canvas"
          @mousedown="startDrawing"
          @mouseleave="stopDrawing"
          @mousemove="draw"
          @mouseup="stopDrawing"
          @touchend.prevent="stopDrawing"
          @touchmove.prevent="drawTouch"
          @touchstart.prevent="startDrawingTouch"
        />
      </div>
      <div v-if="selectedSketchId" class="save-indicator">
        Drawing saved to: {{ selectedSketchTitle }}
      </div>
      <div v-else class="save-indicator empty">
        Select or create a sketch to save your drawing
      </div>
    </div>

    <!-- Sketches Mode -->
    <div v-if="currentMode === 'stamps'" class="stamps-panel">
      <div class="sketch-grid">
        <article
          v-for="sketch in sketches"
          :key="sketch.id"
          class="sketch-card"
          :class="{ selected: selectedSketchId === sketch.id }"
          @click="selectSketch(sketch)"
        >
          <div class="sketch-preview">
            <img v-if="sketch.drawingData" alt="Sketch preview" :src="sketch.drawingData">
            <span v-else class="no-preview">No drawing</span>
          </div>
          <h4>{{ sketch.title }}</h4>
          <p>{{ sketch.description }}</p>
        </article>
        <article v-if="sketches.length === 0" class="sketch-empty">
          No sketches yet. Go to Draw mode to create your first sketch.
        </article>
      </div>
      <div class="add-sketch-area">
        <button class="add-sketch-btn" type="button" @click="showAddSketchForm = !showAddSketchForm">
          {{ showAddSketchForm ? 'Cancel' : '+ New Sketch' }}
        </button>
        <div v-if="showAddSketchForm" class="add-sketch-form">
          <input v-model="newSketchTitle" placeholder="Sketch title" type="text">
          <input v-model="newSketchDescription" placeholder="Description" type="text">
          <button class="create-sketch-btn" type="button" @click="createNewSketch">Create Sketch</button>
        </div>
      </div>
    </div>

    <!-- Sketch Detail Modal -->
    <div v-if="showSketchDetail && selectedSketch" class="sketch-detail-overlay" @click.self="closeSketchDetail">
      <article class="sketch-detail-modal">
        <header class="detail-header">
          <h3>{{ selectedSketch.title }}</h3>
          <button class="close-btn" type="button" @click="closeSketchDetail">x</button>
        </header>
        <div class="detail-body">
          <p class="sketch-description">{{ selectedSketch.description }}</p>
          <div v-if="selectedSketch.drawingData" class="drawing-preview">
            <img alt="Saved drawing" :src="selectedSketch.drawingData">
          </div>
          <div class="sketch-meta">
            <small>Created: {{ formatDate(selectedSketch.createdAt) }}</small>
          </div>
          <div class="sketch-actions">
            <button class="action-btn" type="button" @click="editSketchDrawing">Edit Drawing</button>
            <button class="action-btn danger" type="button" @click="clearThisDrawing">Clear Drawing</button>
            <button class="action-btn danger" type="button" @click="deleteThisSketch">Delete Sketch</button>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
  import { computed, nextTick, onMounted, ref, watch } from 'vue'
  import { useSoulLeatherStore } from '@/apps/soul-leather/stores/soulLeather'

  const store = useSoulLeatherStore()

  const currentMode = ref('draw')
  const canvasRef = ref(null)
  const canvasContainerRef = ref(null)
  const isDrawing = ref(false)
  const brushSize = ref(4)
  const brushColor = ref('#4a352b')
  const lastX = ref(0)
  const lastY = ref(0)

  const selectedSketchId = ref('')
  const showSketchDetail = ref(false)
  const selectedSketch = computed(() => store.sketches.find(s => s.id === selectedSketchId.value))
  const selectedSketchTitle = computed(() => selectedSketch.value?.title || '')

  const showAddSketchForm = ref(false)
  const newSketchTitle = ref('')
  const newSketchDescription = ref('')

  const sketches = computed(() => store.sketches)

  const boardVars = computed(() => ({
    '--board-accent': store.sessionMeta.accent || '#c46f43',
    '--board-ink': store.sessionMeta.ink || '#4a352b',
  }))

  function getCanvasContext () {
    const canvas = canvasRef.value
    if (!canvas) return null
    return canvas.getContext('2d')
  }

  function initCanvas () {
    const canvas = canvasRef.value
    const container = canvasContainerRef.value
    if (!canvas || !container) return

    const rect = container.getBoundingClientRect()
    canvas.width = rect.width
    canvas.height = rect.height

    const ctx = getCanvasContext()
    if (ctx) {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = brushColor.value
      ctx.lineWidth = brushSize.value
    }
  }

  function loadDrawingToCanvas (drawingData) {
    const canvas = canvasRef.value
    const ctx = getCanvasContext()
    if (!canvas || !ctx) return

    if (drawingData) {
      const img = new Image()
      img.addEventListener('load', () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      })
      img.src = drawingData
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }

  function getCanvasCoordinates (event) {
    const canvas = canvasRef.value
    if (!canvas) return { x: 0, y: 0 }

    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height

    if (event.touches && event.touches.length > 0) {
      return {
        x: (event.touches[0].clientX - rect.left) * scaleX,
        y: (event.touches[0].clientY - rect.top) * scaleY,
      }
    }
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    }
  }

  function startDrawing (event) {
    isDrawing.value = true
    const coords = getCanvasCoordinates(event)
    lastX.value = coords.x
    lastY.value = coords.y
  }

  function startDrawingTouch (event) {
    isDrawing.value = true
    const coords = getCanvasCoordinates(event)
    lastX.value = coords.x
    lastY.value = coords.y
  }

  function draw (event) {
    if (!isDrawing.value) return

    const ctx = getCanvasContext()
    if (!ctx) return

    const coords = getCanvasCoordinates(event)

    ctx.strokeStyle = brushColor.value
    ctx.lineWidth = brushSize.value

    ctx.beginPath()
    ctx.moveTo(lastX.value, lastY.value)
    ctx.lineTo(coords.x, coords.y)
    ctx.stroke()

    lastX.value = coords.x
    lastY.value = coords.y
  }

  function drawTouch (event) {
    if (!isDrawing.value) return

    const ctx = getCanvasContext()
    if (!ctx) return

    const coords = getCanvasCoordinates(event)

    ctx.strokeStyle = brushColor.value
    ctx.lineWidth = brushSize.value

    ctx.beginPath()
    ctx.moveTo(lastX.value, lastY.value)
    ctx.lineTo(coords.x, coords.y)
    ctx.stroke()

    lastX.value = coords.x
    lastY.value = coords.y
  }

  function stopDrawing () {
    isDrawing.value = false
  }

  function clearCanvas () {
    const canvas = canvasRef.value
    const ctx = getCanvasContext()
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }

  function getDrawingDataUrl () {
    const canvas = canvasRef.value
    if (!canvas) return ''
    return canvas.toDataURL('image/png')
  }

  function saveDrawing () {
    if (!selectedSketchId.value) {
      alert('Please select a sketch first to save the drawing.')
      return
    }
    const drawingData = getDrawingDataUrl()
    store.saveSketchDrawing(selectedSketchId.value, drawingData)
  }

  function clearThisDrawing () {
    if (!selectedSketchId.value) return
    store.clearSketchDrawing(selectedSketchId.value)
    clearCanvas()
  }

  function deleteThisSketch () {
    if (!selectedSketchId.value) return
    if (!confirm('Are you sure you want to delete this sketch?')) return
    store.deleteSketch(selectedSketchId.value)
    selectedSketchId.value = ''
    showSketchDetail.value = false
  }

  function selectSketch (sketch) {
    selectedSketchId.value = sketch.id
    showSketchDetail.value = true
  }

  function closeSketchDetail () {
    showSketchDetail.value = false
  }

  function editSketchDrawing () {
    showSketchDetail.value = false
    currentMode.value = 'draw'
    nextTick(() => {
      initCanvas()
      if (selectedSketch.value?.drawingData) {
        loadDrawingToCanvas(selectedSketch.value.drawingData)
      }
    })
  }

  function createNewSketch () {
    if (!newSketchTitle.value.trim()) {
      alert('Please enter a title for the sketch.')
      return
    }
    const sketch = store.addSketch({
      title: newSketchTitle.value,
      description: newSketchDescription.value || 'Hand-drawn inspiration',
      drawingData: '',
    })
    selectedSketchId.value = sketch.id
    newSketchTitle.value = ''
    newSketchDescription.value = ''
    showAddSketchForm.value = false
    currentMode.value = 'draw'
    nextTick(() => {
      initCanvas()
    })
  }

  function formatDate (dateStr) {
    if (!dateStr) return 'Unknown'
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  watch(brushSize, () => {
    const ctx = getCanvasContext()
    if (ctx) {
      ctx.lineWidth = brushSize.value
    }
  })

  watch(brushColor, () => {
    const ctx = getCanvasContext()
    if (ctx) {
      ctx.strokeStyle = brushColor.value
    }
  })

  onMounted(() => {
    nextTick(() => {
      initCanvas()
    })
  })
</script>

<style scoped>
.inspiration-board {
  --board-accent: #c46f43;
  --board-ink: #4a352b;
  border-radius: 20px;
  background: rgba(255, 251, 245, 0.92);
  box-shadow: 0 12px 28px rgba(45, 33, 26, 0.1);
  padding: 16px;
  margin-bottom: 12px;
}

.board-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.board-header h3 {
  margin: 0;
  font-family: 'Iowan Old Style', 'Palatino Linotype', serif;
  font-size: 1.2rem;
  color: var(--board-ink);
}

.mode-tabs {
  display: flex;
  gap: 4px;
  background: rgba(74, 53, 43, 0.08);
  padding: 4px;
  border-radius: 12px;
}

.tab-btn {
  padding: 6px 14px;
  border: none;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  font-size: 0.88rem;
  transition: background 0.2s, color 0.2s;
  color: #6b5b4f;
}

.tab-btn.active {
  background: var(--board-accent);
  color: #fff;
}

.tab-btn:hover:not(.active) {
  background: rgba(196, 111, 67, 0.15);
}

/* Draw Mode Styles */
.draw-panel {
  display: grid;
  gap: 10px;
}

.canvas-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  padding: 10px;
  background: rgba(255, 255, 255, 0.7);
  border-radius: 12px;
}

.brush-label,
.color-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  color: #6b5b4f;
}

.brush-slider {
  width: 80px;
  accent-color: var(--board-accent);
}

.brush-preview {
  background: #4a352b;
  border-radius: 50%;
  display: inline-block;
  min-width: 4px;
  min-height: 4px;
}

.color-picker {
  width: 32px;
  height: 32px;
  padding: 0;
  border: 2px solid rgba(74, 53, 43, 0.2);
  border-radius: 8px;
  cursor: pointer;
}

.clear-btn {
  padding: 8px 14px;
  border: 1px solid rgba(74, 53, 43, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  font-size: 0.85rem;
  color: #6b5b4f;
  margin-left: auto;
}

.clear-btn:hover {
  background: rgba(192, 57, 43, 0.1);
}

.save-btn {
  padding: 8px 16px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--board-accent), #9a5f43);
  color: #fff;
  cursor: pointer;
  font-size: 0.85rem;
  font-weight: 600;
}

.save-btn:hover {
  background: linear-gradient(135deg, #d47f53, #b06f53);
}

.canvas-container {
  border-radius: 12px;
  overflow: hidden;
  border: 2px solid rgba(74, 53, 43, 0.15);
  background: #fff;
}

.drawing-canvas {
  display: block;
  width: 100%;
  height: 280px;
  cursor: crosshair;
  touch-action: none;
}

.save-indicator {
  text-align: center;
  font-size: 0.82rem;
  color: #7f6f5f;
  padding: 6px;
  background: rgba(196, 111, 67, 0.08);
  border-radius: 8px;
}

.save-indicator.empty {
  background: rgba(74, 53, 43, 0.06);
}

/* Sketches Mode Styles */
.stamps-panel {
  display: grid;
  gap: 12px;
}

.sketch-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 10px;
}

.sketch-card {
  border-radius: 14px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(74, 53, 43, 0.12);
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
}

.sketch-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(45, 33, 26, 0.12);
}

.sketch-card.selected {
  border: 2px solid var(--board-accent);
  box-shadow: 0 0 0 3px rgba(196, 111, 67, 0.2);
}

.sketch-preview {
  height: 80px;
  border-radius: 8px;
  background: rgba(74, 53, 43, 0.06);
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.sketch-preview img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.no-preview {
  font-size: 0.78rem;
  color: #9a8a7a;
}

.sketch-card h4 {
  margin: 0 0 4px;
  font-size: 0.92rem;
  color: var(--board-ink);
}

.sketch-card p {
  margin: 0;
  font-size: 0.78rem;
  color: #7f6f5f;
  line-height: 1.4;
}

.sketch-empty {
  grid-column: 1 / -1;
  text-align: center;
  padding: 24px;
  color: #8a7a6a;
  font-size: 0.9rem;
}

.add-sketch-area {
  padding: 10px;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 12px;
}

.add-sketch-btn {
  padding: 8px 16px;
  border: 1px dashed rgba(74, 53, 43, 0.3);
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  font-size: 0.88rem;
  color: #6b5b4f;
  width: 100%;
}

.add-sketch-btn:hover {
  background: rgba(196, 111, 67, 0.08);
}

.add-sketch-form {
  display: grid;
  gap: 8px;
  margin-top: 10px;
}

.add-sketch-form input,
.add-sketch-form select {
  padding: 8px 12px;
  border: 1px solid rgba(74, 53, 43, 0.18);
  border-radius: 10px;
  font: inherit;
  background: rgba(255, 255, 255, 0.9);
}

.create-sketch-btn {
  padding: 10px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--board-accent), #9a5f43);
  color: #fff;
  cursor: pointer;
  font-weight: 600;
}

/* Sketch Detail Modal */
.sketch-detail-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.sketch-detail-modal {
  background: #fffef6;
  border-radius: 24px;
  padding: 20px;
  max-width: 400px;
  width: 100%;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.detail-header h3 {
  margin: 0;
  color: var(--board-ink);
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: rgba(74, 53, 43, 0.1);
  cursor: pointer;
  font-size: 1.1rem;
  color: #6b5b4f;
}

.detail-body {
  display: grid;
  gap: 12px;
}

.sketch-description {
  margin: 0;
  line-height: 1.6;
  color: #6b5b4f;
}

.drawing-preview {
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
  border: 1px solid rgba(74, 53, 43, 0.12);
}

.drawing-preview img {
  display: block;
  width: 100%;
  height: auto;
}

.sketch-meta {
  text-align: center;
  color: #9a8a7a;
  font-size: 0.8rem;
}

.sketch-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.action-btn {
  flex: 1;
  min-width: 100px;
  padding: 10px;
  border: 1px solid rgba(74, 53, 43, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  font-size: 0.88rem;
  color: #6b5b4f;
}

.action-btn.danger:hover {
  background: rgba(192, 57, 43, 0.1);
  color: #c0392b;
}
</style>
