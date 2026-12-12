<template>
  <article class="show-card" :data-testid="`seat-show-card-${show.id}`">
    <div class="poster">
      <img
        v-if="show.posterUrl"
        :alt="show.title"
        class="poster-img"
        loading="lazy"
        :src="show.posterUrl"
      >
      <div v-else class="poster-fallback" :class="`tone-${show.posterTone || 'ember'}`" />
      <div class="poster-overlay" />
      <span class="poster-mark">{{ show.posterMark }}</span>
      <span class="poster-badge">{{ show.moodTag }}</span>
    </div>
    <div class="body">
      <div class="topline">
        <div class="title-block">
          <h3>{{ show.title }}</h3>
          <p class="meta">{{ show.genre }} · {{ show.duration }}min</p>
        </div>
        <span class="rating" :title="ratingTip">{{ show.rating }}</span>
      </div>

      <p class="synopsis">{{ show.synopsis }}</p>

      <!-- Integration Guide: Format Description -->
      <div class="format-section">
        <span class="format-label">Format:</span>
        <div class="chips">
          <span
            v-for="format in show.formats"
            :key="format"
            class="chip"
            :title="formatTip(format)"
          >{{ format }}</span>
        </div>
      </div>

      <!-- Next Showtime Info -->
      <div v-if="nextShowtime" class="next-slot">
        <div class="next-slot-main">
          <strong>{{ nextShowtime.time }}</strong>
          <span class="next-slot-hall">{{ nextShowtime.hall }}</span>
        </div>
        <span class="next-slot-status" :class="nextShowtime.sellStatus === 'Falling fast' ? 'urgent' : 'available'">
          {{ nextShowtime.sellStatus }}
        </span>
      </div>

      <!-- Action Buttons -->
      <div class="actions">
        <button class="ghost-btn" type="button" @click="$emit('preview', show.id)">View Details</button>
        <button class="primary-btn" type="button" @click="$emit('select', show.id)">Select Seats</button>
      </div>

      <!-- Bottom Guide Tip -->
      <div class="card-guide">
        <span class="guide-hint">Click "Select Seats" to start booking</span>
      </div>
    </div>
  </article>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    show: {
      type: Object,
      required: true,
    },
    selectedDateKey: {
      type: String,
      default: '',
    },
  })

  defineEmits(['select', 'preview'])

  const nextShowtime = computed(() => {
    return (props.show.showtimes || []).find(item => item.dateKey === props.selectedDateKey) || props.show.showtimes?.[0] || null
  })

  const ratingTip = computed(() => {
    const r = props.show.rating
    if (r >= 9) return 'Douban high score, highly recommended'
    if (r >= 8) return 'Douban high score, great reputation'
    if (r >= 7) return 'Above average, worth watching'
    return 'Average Douban rating'
  })

  function formatTip (format) {
    const tips = {
      'IMAX': 'Large format, clearer picture, wider view',
      '3D': 'Stereoscopic film, requires 3D glasses',
      '2D': 'Standard format, original picture',
      '4D': 'Includes motion, vibration, scent effects',
      'Dolby': 'Dolby Atmos, surround sound experience',
    }
    return tips[format] || format
  }
</script>

<style scoped>
.show-card {
  display: grid;
  grid-template-columns: 130px minmax(0, 1fr);
  gap: 18px;
  padding: 18px;
  border-radius: 24px;
  background: linear-gradient(145deg, rgba(28, 16, 18, 0.96), rgba(62, 33, 30, 0.92));
  border: 1px solid rgba(255, 214, 160, 0.16);
  box-shadow: 0 18px 40px rgba(12, 5, 7, 0.22);
}

.poster {
  position: relative;
  min-height: 180px;
  border-radius: 18px;
  overflow: hidden;
  display: flex;
  align-items: flex-end;
  justify-content: flex-start;
  padding: 14px;
  color: #fff8ec;
}

.poster-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
}

.poster-fallback {
  position: absolute;
  inset: 0;
}

.poster-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.7) 60%, rgba(14, 10, 13, 0.95) 100%);
  z-index: 0;
}

.poster::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at top right, rgba(255, 255, 255, 0.18), transparent 40%);
  z-index: 1;
}

.poster-mark {
  position: relative;
  z-index: 2;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
}

.poster-badge {
  position: absolute;
  right: 12px;
  top: 12px;
  z-index: 2;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(14, 10, 13, 0.45);
  backdrop-filter: blur(6px);
  font-size: 13px;
  color: #fff8ec;
  border: 1px solid rgba(255, 214, 160, 0.2);
}

.body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.topline {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.title-block h3 {
  margin: 0;
  color: #fff6ea;
  font-size: 26px;
  font-weight: 700;
}

.title-block .meta {
  margin: 8px 0 0;
  font-size: 16px;
  color: rgba(255, 241, 226, 0.75);
}

.topline p,
.synopsis {
  margin: 0;
  color: rgba(255, 241, 226, 0.72);
}

.synopsis {
  font-size: 16px;
  line-height: 1.6;
}

.rating {
  min-width: 56px;
  text-align: center;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(255, 221, 169, 0.18);
  color: #ffe4b8;
  font-weight: 700;
  font-size: 18px;
  cursor: help;
  flex-shrink: 0;
}

/* Format Description Area */
.format-section {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.format-label {
  font-size: 15px;
  color: rgba(255, 239, 220, 0.7);
  flex-shrink: 0;
}

.chips {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.chip {
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(255, 244, 225, 0.1);
  color: rgba(255, 240, 218, 0.92);
  font-size: 15px;
  font-weight: 600;
  cursor: help;
  border: 1px solid rgba(255, 224, 181, 0.15);
}

/* Showtime Information */
.next-slot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 16px;
  border-radius: 16px;
  background: rgba(255, 244, 225, 0.08);
  border: 1px solid rgba(255, 224, 181, 0.1);
}

.next-slot-main {
  display: flex;
  align-items: center;
  gap: 14px;
}

.next-slot strong {
  color: #fff2db;
  font-size: 22px;
}

.next-slot-hall {
  color: rgba(255, 239, 220, 0.7);
  font-size: 16px;
}

.next-slot-status {
  padding: 8px 14px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 600;
}

.next-slot-status.available {
  background: rgba(100, 180, 120, 0.2);
  color: #90ee90;
}

.next-slot-status.urgent {
  background: rgba(255, 120, 100, 0.2);
  color: #ffb090;
}

/* Action Buttons */
.actions {
  display: flex;
  gap: 14px;
  margin-top: auto;
}

.primary-btn,
.ghost-btn {
  flex: 1;
  border: none;
  border-radius: 14px;
  padding: 14px 18px;
  font-weight: 700;
  font-size: 17px;
  cursor: pointer;
  text-align: center;
  min-height: 52px;
}

.primary-btn {
  background: linear-gradient(135deg, #ffba72, #d86a33);
  color: #321710;
}

.ghost-btn {
  background: rgba(255, 241, 226, 0.1);
  color: #fff4e6;
  border: 1px solid rgba(255, 224, 181, 0.2);
}

/* Bottom Guide Tip */
.card-guide {
  padding-top: 10px;
  border-top: 1px solid rgba(255, 224, 181, 0.08);
}

.guide-hint {
  font-size: 14px;
  color: rgba(255, 239, 220, 0.5);
}

@media (max-width: 720px) {
  .show-card {
    grid-template-columns: 1fr;
  }

  .poster {
    min-height: 160px;
  }

  .topline {
    flex-direction: column;
    gap: 10px;
  }

  .rating {
    align-self: flex-start;
  }

  .next-slot {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
}
</style>
