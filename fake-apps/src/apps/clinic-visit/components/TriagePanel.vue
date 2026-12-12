<template>
  <div class="triage-panel">
    <div class="triage-header">
      <svg
        class="triage-icon"
        fill="currentColor"
        height="18"
        viewBox="0 0 24 24"
        width="18"
      >
        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z" />
      </svg>
      <span>Triage Information</span>
      <span v-if="llmAnalysis" class="llm-badge">AI Analysis</span>
    </div>
    <v-combobox
      chips
      clearable
      data-testid="clinic-triage-symptom"
      density="comfortable"
      :items="symptomOptions"
      label="Symptoms (can type)"
      :model-value="triage.symptom"
      placeholder="Enter or select symptoms, AI will perform intelligent triage"
      @update:model-value="$emit('update:symptom', $event)"
    />
    <!-- LLM Analysis Result Display -->
    <div v-if="llmAnalysis" class="llm-analysis-box">
      <div class="analysis-row">
        <span class="analysis-label">Recognized Keywords</span>
        <div class="analysis-tags">
          <span v-for="kw in llmAnalysis.matchedKeywords" :key="kw" class="keyword-tag">{{ kw }}</span>
          <span v-if="llmAnalysis.matchedKeywords.length === 0" class="no-match">No specific keywords recognized</span>
        </div>
      </div>
      <div class="analysis-row">
        <span class="analysis-label">Recommended Specialty</span>
        <div class="analysis-tags">
          <span v-for="spec in llmAnalysis.recommendedSpecialties" :key="spec" class="specialty-tag">{{ spec }}</span>
        </div>
      </div>
      <div class="analysis-row">
        <span class="analysis-label">Severity</span>
        <span :class="`severity-${llmAnalysis.severity}`">{{ llmAnalysis.severity }}</span>
        <span class="confidence">(Confidence {{ (llmAnalysis.confidence * 100).toFixed(0) }}%)</span>
      </div>
    </div>
    <div class="severity-label">
      <svg fill="currentColor" height="14" viewBox="0 0 24 24" width="14">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
      </svg>
      Severity:
      <strong :class="`severity-level-${triage.severity}`">{{ severityLabel }}</strong>
    </div>
    <div class="severity-control" data-testid="clinic-triage-severity">
      <div class="severity-track">
        <div class="severity-fill" :style="{ width: `${((triage.severity - 1) / 4) * 100}%` }" />
        <div class="severity-bubbles">
          <span
            v-for="item in [1, 2, 3, 4, 5]"
            :key="item"
            class="severity-bubble"
            :class="{ active: item <= triage.severity, current: item === triage.severity }"
          />
        </div>
      </div>
      <input
        class="severity-range"
        max="5"
        min="1"
        step="1"
        type="range"
        :value="triage.severity"
        @change="$emit('update:severity', Number($event.target.value || triage.severity))"
        @input="$emit('update:severity', Number($event.target.value || triage.severity))"
      >
      <div class="severity-scale">
        <span v-for="item in [1, 2, 3, 4, 5]" :key="item" :class="{ 'scale-active': item === triage.severity }">{{ item }}</span>
      </div>
    </div>
    <v-select
      data-testid="clinic-triage-mode"
      density="comfortable"
      :items="['Online', 'In-Person']"
      label="Consultation Mode"
      :model-value="triage.mode"
      @update:model-value="$emit('update:mode', $event)"
    />
    <v-select
      data-testid="clinic-triage-preferred-time"
      density="comfortable"
      :items="['Any', 'Morning', 'Afternoon', 'Evening']"
      label="Preferred Time"
      :model-value="triage.preferredTime"
      @update:model-value="$emit('update:preferred-time', $event)"
    />
  </div>
</template>

<script setup>
  import { computed } from 'vue'
  import { analyzeSymptom } from '@/apps/clinic-visit/services/llmService.js'

  const props = defineProps({
    triage: {
      type: Object,
      required: true,
    },
    symptomOptions: {
      type: Array,
      default: () => [],
    },
  })

  defineEmits(['update:symptom', 'update:severity', 'update:mode', 'update:preferred-time'])

  const severityLabel = computed(() => {
    const labels = { 1: 'Mild', 2: 'Moderate', 3: 'Serious', 4: 'Severe', 5: 'Critical' }
    return labels[props.triage.severity] || 'Moderate'
  })

  // LLM real-time symptom analysis
  const llmAnalysis = computed(() => {
    if (!props.triage.symptom) return null
    return analyzeSymptom(props.triage.symptom)
  })
</script>

<style scoped>
.triage-panel {
  margin-top: 14px;
  padding: 16px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.triage-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e2e8f0;
  color: #1e293b;
  font-weight: 700;
  font-size: 0.95rem;
}

.triage-icon {
  color: #0891b2;
  flex-shrink: 0;
}

.severity-label {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
  margin-bottom: 6px;
  color: #475569;
  font-size: 0.85rem;
}

.severity-label svg {
  color: #0891b2;
}

.severity-label strong {
  font-weight: 700;
  transition: color 0.2s ease;
}

.severity-level-1 { color: #10b981; }
.severity-level-2 { color: #3b82f6; }
.severity-level-3 { color: #f59e0b; }
.severity-level-4 { color: #f97316; }
.severity-level-5 { color: #ef4444; }

.severity-control {
  display: grid;
  gap: 6px;
  position: relative;
}

.severity-track {
  position: relative;
  height: 8px;
  background: #e2e8f0;
  border-radius: 4px;
  margin-bottom: 4px;
}

.severity-fill {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  background: linear-gradient(90deg, #10b981, #3b82f6, #f59e0b, #f97316, #ef4444);
  border-radius: 4px;
  transition: width 0.15s ease;
}

.severity-bubbles {
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  transform: translateY(-50%);
  display: flex;
  justify-content: space-between;
  padding: 0 4px;
  pointer-events: none;
}

.severity-bubble {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #ffffff;
  border: 2px solid #e2e8f0;
  transition: all 0.2s ease;
}

.severity-bubble.active {
  border-color: #0891b2;
  background: #0891b2;
}

.severity-bubble.current {
  width: 16px;
  height: 16px;
  border-color: #0891b2;
  background: #0891b2;
  box-shadow: 0 0 0 4px rgba(8, 145, 178, 0.2);
}

.severity-range {
  width: 100%;
  height: 6px;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  position: relative;
  z-index: 2;
}

.severity-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 24px;
  height: 24px;
  background: #0891b2;
  border-radius: 50%;
  cursor: grab;
  border: 4px solid #ffffff;
  box-shadow: 0 2px 8px rgba(8, 145, 178, 0.3);
}

.severity-range::-moz-range-thumb {
  width: 24px;
  height: 24px;
  background: #0891b2;
  border-radius: 50%;
  border: 4px solid #ffffff;
  cursor: grab;
  box-shadow: 0 2px 8px rgba(8, 145, 178, 0.3);
}

.severity-range:focus-visible {
  outline: 2px solid #0891b2;
  outline-offset: 2px;
}

.severity-scale {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
}

.severity-scale span {
  transition: color 0.2s ease;
}

.severity-scale .scale-active {
  color: #0891b2;
  font-weight: 700;
}

/* LLM Badge */
.llm-badge {
  margin-left: auto;
  padding: 2px 10px;
  border-radius: 999px;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: #ffffff;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}

/* LLM Analysis Box */
.llm-analysis-box {
  margin-top: 14px;
  padding: 14px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(99, 102, 241, 0.06), rgba(139, 92, 246, 0.06));
  border: 1px solid rgba(99, 102, 241, 0.2);
}

.analysis-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 0.85rem;
}

.analysis-row:last-child {
  margin-bottom: 0;
}

.analysis-label {
  flex-shrink: 0;
  width: 72px;
  color: #64748b;
  font-weight: 600;
}

.analysis-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.keyword-tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: #dbeafe;
  color: #1d4ed8;
  font-size: 0.8rem;
  font-weight: 500;
}

.specialty-tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: #ffffff;
  font-size: 0.8rem;
  font-weight: 600;
}

.no-match {
  color: #94a3b8;
  font-style: italic;
}

.severity-Critical {
  color: #ef4444;
  font-weight: 700;
}

.severity-Serious {
  color: #f97316;
  font-weight: 700;
}

.severity-Mild {
  color: #10b981;
  font-weight: 600;
}

.confidence {
  color: #94a3b8;
  font-size: 0.8rem;
}
</style>
