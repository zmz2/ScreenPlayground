<template>
  <canvas ref="canvasRef" class="particle-canvas" />
</template>

<script setup>
  import { onMounted, onUnmounted, ref, watch } from 'vue'

  const props = defineProps({ healthScore: { type: Number, default: 80 } })

  const canvasRef = ref(null)
  let ctx = null
  let animId = null
  let particles = []
  let w = 0, h = 0

  function getColor (score) {
    if (score >= 80) return { r: 42, g: 109, b: 255, a: 0.6 }
    if (score >= 60) return { r: 255, g: 140, b: 66, a: 0.6 }
    return { r: 255, g: 82, b: 82, a: 0.7 }
  }

  function init () {
    const canvas = canvasRef.value
    if (!canvas) return
    ctx = canvas.getContext('2d')
    resize()
    particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 2 + 0.5,
    }))
    animate()
  }

  function resize () {
    w = window.innerWidth
    h = window.innerHeight
    canvasRef.value.width = w
    canvasRef.value.height = h
  }

  function animate () {
    if (!ctx) return
    ctx.clearRect(0, 0, w, h)
    const color = getColor(props.healthScore)
    const time = Date.now() * 0.001
    const pulse = 0.8 + Math.sin(time * 0.8) * 0.2

    for (const [i, p] of particles.entries()) {
      p.x += p.vx
      p.y += p.vy
      if (p.x < 0 || p.x > w) p.vx *= -1
      if (p.y < 0 || p.y > h) p.vy *= -1

      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r * pulse, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${color.r},${color.g},${color.b},${color.a * pulse})`
      ctx.fill()

      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j]
        const dx = p.x - p2.x, dy = p.y - p2.y
        const dist = Math.hypot(dx, dy)
        if (dist < 120) {
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(p2.x, p2.y)
          ctx.strokeStyle = `rgba(${color.r},${color.g},${color.b},${(1 - dist / 120) * 0.15 * pulse})`
          ctx.stroke()
        }
      }
    }

    animId = requestAnimationFrame(animate)
  }

  onMounted(() => {
    init(); window.addEventListener('resize', resize)
  })
  onUnmounted(() => {
    cancelAnimationFrame(animId); window.removeEventListener('resize', resize)
  })
</script>

<style scoped>
.particle-canvas {
  position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
  pointer-events: none; z-index: 0;
}
</style>
