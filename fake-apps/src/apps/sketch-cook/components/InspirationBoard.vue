<template>
  <section class="inspiration-board">
    <div class="board-header">
      <h3>Inspiration Board</h3>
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
          Stamps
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
        <button class="save-btn" type="button" @click="saveDrawing">Save Drawing</button>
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
      <div v-if="selectedPinId" class="save-indicator">
        Drawing saved to: {{ selectedPinTitle }}
      </div>
    </div>

    <!-- Stamps Mode -->
    <div v-if="currentMode === 'stamps'" class="stamps-panel">
      <div class="pin-grid">
        <article
          v-for="pin in inspirationBoard"
          :key="pin.id"
          class="pin-card"
          :class="{ selected: selectedPinId === pin.id }"
          :style="{ '--pin-bg': pin.palette }"
          @click="selectPin(pin)"
        >
          <div class="pin-stamp">{{ pin.stamp }}</div>
          <h4>{{ pin.title }}</h4>
          <p>{{ pin.caption }}</p>
          <div v-if="pin.drawingData" class="has-drawing">Has Drawing</div>
        </article>
        <article v-if="inspirationBoard.length === 0" class="pin-empty">
          No inspiration pins yet. Add a recipe to create pins.
        </article>
      </div>
      <div class="add-pin-area">
        <button class="add-pin-btn" type="button" @click="showAddPinForm = !showAddPinForm">
          {{ showAddPinForm ? 'Cancel' : '+ Add Pin' }}
        </button>
        <div v-if="showAddPinForm" class="add-pin-form">
          <input v-model="newPinTitle" placeholder="Pin title" type="text">
          <input v-model="newPinCaption" placeholder="Caption" type="text">
          <select v-model="newPinStamp">
            <option value="Pin">Pin</option>
            <option value="Tape">Tape</option>
            <option value="Clip">Clip</option>
            <option value="Corner">Corner</option>
          </select>
          <button class="create-pin-btn" type="button" @click="createNewPin">Create Pin</button>
        </div>
      </div>
    </div>

    <!-- Pin Detail Modal -->
    <div v-if="showPinDetail && selectedPin" class="pin-detail-overlay" @click.self="closePinDetail">
      <article class="pin-detail-modal">
        <header class="detail-header">
          <h3>{{ selectedPin.title }}</h3>
          <button class="close-btn" type="button" @click="closePinDetail">x</button>
        </header>
        <div class="detail-body">
          <div class="pin-stamp-large">{{ selectedPin.stamp }}</div>
          <p class="pin-caption">{{ selectedPin.caption }}</p>
          <div v-if="selectedPin.drawingData" class="drawing-preview">
            <img alt="Saved drawing" :src="selectedPin.drawingData">
          </div>
          <div class="pin-actions">
            <button class="action-btn" type="button" @click="editPinDrawing">Edit Drawing</button>
            <button class="action-btn danger" type="button" @click="clearThisDrawing">Clear Drawing</button>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
  import { computed, nextTick, onMounted, ref, watch } from 'vue'
  import { useSketchCookStore } from '@/apps/sketch-cook/stores/sketchCook'

  const store = useSketchCookStore()

  const currentMode = ref('draw')
  const canvasRef = ref(null)
  const canvasContainerRef = ref(null)
  const isDrawing = ref(false)
  const brushSize = ref(4)
  const brushColor = ref('#3d3d3d')
  const lastX = ref(0)
  const lastY = ref(0)

  const selectedPinId = ref('')
  const showPinDetail = ref(false)
  const selectedPin = computed(() => store.inspirationBoard.find(p => p.id === selectedPinId.value))
  const selectedPinTitle = computed(() => selectedPin.value?.title || '')

  const showAddPinForm = ref(false)
  const newPinTitle = ref('')
  const newPinCaption = ref('')
  const newPinStamp = ref('Pin')

  const inspirationBoard = computed(() => store.inspirationBoard)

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
    if (!selectedPinId.value) {
      alert('Please select a pin first to save the drawing.')
      return
    }
    const drawingData = getDrawingDataUrl()
    store.savePinDrawing(selectedPinId.value, drawingData)
  }

  function clearThisDrawing () {
    if (!selectedPinId.value) return
    store.clearPinDrawing(selectedPinId.value)
    clearCanvas()
  }

  function selectPin (pin) {
    selectedPinId.value = pin.id
    showPinDetail.value = true
    nextTick(() => {
      if (currentMode.value === 'draw') {
        initCanvas()
        loadDrawingToCanvas(pin.drawingData)
      }
    })
  }

  function closePinDetail () {
    showPinDetail.value = false
  }

  function editPinDrawing () {
    showPinDetail.value = false
    currentMode.value = 'draw'
    nextTick(() => {
      initCanvas()
      if (selectedPin.value?.drawingData) {
        loadDrawingToCanvas(selectedPin.value.drawingData)
      }
    })
  }

  function createNewPin () {
    if (!newPinTitle.value.trim()) {
      alert('Please enter a title for the pin.')
      return
    }
    store.addPin({
      title: newPinTitle.value,
      caption: newPinCaption.value || 'Add your visual and flavor ideas here.',
      stamp: newPinStamp.value,
      palette: '#f3dccb',
    })
    newPinTitle.value = ''
    newPinCaption.value = ''
    newPinStamp.value = 'Pin'
    showAddPinForm.value = false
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
  border-radius: 20px;
  background: rgba(255, 252, 246, 0.9);
  box-shadow: 0 12px 28px rgba(87, 60, 38, 0.12);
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
}

.mode-tabs {
  display: flex;
  gap: 4px;
  background: rgba(78, 55, 40, 0.08);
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
  color: #5b4637;
}

.tab-btn.active {
  background: #8d4f3f;
  color: #fff;
}

.tab-btn:hover:not(.active) {
  background: rgba(141, 79, 63, 0.15);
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
  color: #5b4637;
}

.brush-slider {
  width: 80px;
  accent-color: #8d4f3f;
}

.brush-preview {
  background: #3d3d3d;
  border-radius: 50%;
  display: inline-block;
  min-width: 4px;
  min-height: 4px;
}

.color-picker {
  width: 32px;
  height: 32px;
  padding: 0;
  border: 2px solid rgba(78, 55, 40, 0.2);
  border-radius: 8px;
  cursor: pointer;
}

.clear-btn {
  padding: 8px 14px;
  border: 1px solid rgba(78, 55, 40, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  font-size: 0.85rem;
  color: #5b4637;
  margin-left: auto;
}

.clear-btn:hover {
  background: rgba(192, 57, 43, 0.1);
}

.save-btn {
  padding: 8px 16px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, #8d4f3f, #6d3f2f);
  color: #fff;
  cursor: pointer;
  font-size: 0.85rem;
  font-weight: 600;
}

.save-btn:hover {
  background: linear-gradient(135deg, #a05f4f, #7d4f3f);
}

.canvas-container {
  border-radius: 12px;
  overflow: hidden;
  border: 2px solid rgba(78, 55, 40, 0.15);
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
  background: rgba(141, 79, 63, 0.08);
  border-radius: 8px;
}

/* Stamps Mode Styles */
.stamps-panel {
  display: grid;
  gap: 12px;
}

.pin-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 10px;
}

.pin-card {
  --pin-bg: #f3dccb;
  border-radius: 14px;
  padding: 12px;
  background: linear-gradient(145deg, var(--pin-bg), rgba(255, 255, 255, 0.9));
  border: 1px solid rgba(78, 55, 40, 0.12);
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
}

.pin-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(87, 60, 38, 0.15);
}

.pin-card.selected {
  border: 2px solid #8d4f3f;
  box-shadow: 0 0 0 3px rgba(141, 79, 63, 0.2);
}

.pin-stamp {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 6px;
  background: rgba(78, 55, 40, 0.15);
  font-size: 0.72rem;
  font-weight: 700;
  margin-bottom: 6px;
}

.pin-card h4 {
  margin: 0 0 4px;
  font-size: 0.92rem;
}

.pin-card p {
  margin: 0;
  font-size: 0.78rem;
  color: #6b5b4f;
  line-height: 1.4;
}

.has-drawing {
  margin-top: 6px;
  font-size: 0.72rem;
  color: #8d4f3f;
  font-weight: 600;
}

.pin-empty {
  grid-column: 1 / -1;
  text-align: center;
  padding: 24px;
  color: #7f6f5f;
  font-size: 0.9rem;
}

.add-pin-area {
  padding: 10px;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 12px;
}

.add-pin-btn {
  padding: 8px 16px;
  border: 1px dashed rgba(78, 55, 40, 0.3);
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  font-size: 0.88rem;
  color: #5b4637;
  width: 100%;
}

.add-pin-btn:hover {
  background: rgba(141, 79, 63, 0.08);
}

.add-pin-form {
  display: grid;
  gap: 8px;
  margin-top: 10px;
}

.add-pin-form input,
.add-pin-form select {
  padding: 8px 12px;
  border: 1px solid rgba(78, 55, 40, 0.18);
  border-radius: 10px;
  font: inherit;
  background: rgba(255, 255, 255, 0.9);
}

.create-pin-btn {
  padding: 10px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, #8d4f3f, #6d3f2f);
  color: #fff;
  cursor: pointer;
  font-weight: 600;
}

/* Pin Detail Modal */
.pin-detail-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.pin-detail-modal {
  background: #fffef8;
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
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: rgba(78, 55, 40, 0.1);
  cursor: pointer;
  font-size: 1.1rem;
  color: #5b4637;
}

.detail-body {
  display: grid;
  gap: 12px;
}

.pin-stamp-large {
  display: inline-block;
  padding: 6px 14px;
  border-radius: 10px;
  background: rgba(78, 55, 40, 0.12);
  font-size: 0.88rem;
  font-weight: 700;
}

.pin-caption {
  margin: 0;
  line-height: 1.6;
  color: #5b4637;
}

.drawing-preview {
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
  border: 1px solid rgba(78, 55, 40, 0.12);
}

.drawing-preview img {
  display: block;
  width: 100%;
  height: auto;
}

.pin-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  flex: 1;
  padding: 10px;
  border: 1px solid rgba(78, 55, 40, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  font-size: 0.88rem;
  color: #5b4637;
}

.action-btn.danger:hover {
  background: rgba(192, 57, 43, 0.1);
  color: #c0392b;
}
</style>
