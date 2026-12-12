<template>
  <v-card class="qa-preview" variant="outlined">
    <v-card-title class="qa-preview-title">
      Preview
      <v-spacer />
      <QualityAuditStatusChip :value="evidence?.type || ''" />
    </v-card-title>
    <v-card-text v-if="evidence" class="qa-preview-body">
      <div class="qa-preview-hero">
        <v-img
          v-if="evidence.type === 'image'"
          class="qa-preview-img"
          cover
          height="220"
          :src="heroDataUrl"
        />
        <div v-else class="qa-preview-file">
          <v-icon class="qa-preview-ic" size="42">{{ iconName }}</v-icon>
          <div>
            <strong class="qa-preview-name">{{ evidence.name }}</strong>
            <p class="qa-preview-sub">mock preview: {{ evidence.type }} · {{ evidence.source }}</p>
          </div>
        </div>
      </div>

      <div class="qa-preview-meta">
        <div class="qa-meta-row">
          <span class="qa-meta-k">Upload Time</span>
          <span class="qa-meta-v">{{ evidence.uploadedAt }}</span>
        </div>
        <div class="qa-meta-row">
          <span class="qa-meta-k">Source</span>
          <span class="qa-meta-v">{{ evidence.source }}</span>
        </div>
        <div class="qa-meta-row">
          <span class="qa-meta-k">Tags</span>
          <div class="qa-meta-tags">
            <v-chip
              v-for="tag in (evidence.tags || [])"
              :key="tag"
              color="primary"
              label
              size="x-small"
              variant="tonal"
            >
              {{ tag }}
            </v-chip>
            <span v-if="(evidence.tags || []).length === 0" class="qa-meta-muted">None</span>
          </div>
        </div>
        <div class="qa-meta-row">
          <span class="qa-meta-k">Related</span>
          <span class="qa-meta-v">
            Inspection {{ evidence.relatedInspectionId || '-' }} · NC {{ (evidence.relatedNcIds || []).length }}
          </span>
        </div>
      </div>

      <v-divider class="my-3" />

      <div class="qa-preview-actions">
        <slot name="actions" />
      </div>
    </v-card-text>
    <v-card-text v-else>
      <p class="qa-preview-empty">Select evidence from the left to preview.</p>
    </v-card-text>
  </v-card>
</template>

<script setup>
  import { computed } from 'vue'
  import QualityAuditStatusChip from '@/apps/quality-audit/components/QualityAuditStatusChip.vue'

  const props = defineProps({
    evidence: { type: Object, default: null },
  })

  const iconName = computed(() => {
    const type = props.evidence?.type
    if (type === 'pdf') return 'mdi-file-pdf-box'
    if (type === 'log') return 'mdi-file-delimited-outline'
    return 'mdi-file-outline'
  })

  const heroDataUrl = computed(() => {
    // Avoid external assets: render a compact inline SVG gradient as mock image.
    const name = String(props.evidence?.name || 'Evidence')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="720"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a6cff"/><stop offset="1" stop-color="#00b3ff"/></linearGradient></defs><rect width="1200" height="720" fill="url(#g)"/><circle cx="240" cy="200" r="160" fill="rgba(255,255,255,0.18)"/><circle cx="980" cy="520" r="260" fill="rgba(255,255,255,0.12)"/><text x="72" y="640" font-family="Roboto, Arial" font-size="44" fill="rgba(255,255,255,0.92)">${escapeXml(name.slice(0, 38))}</text><text x="72" y="688" font-family="Roboto, Arial" font-size="22" fill="rgba(255,255,255,0.72)">mock preview</text></svg>`
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })

  function escapeXml (input) {
    return String(input)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll('\'', '&apos;')
  }
</script>

<style scoped>
.qa-preview {
  border-radius: 18px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.92);
}

.qa-preview-title {
  font-weight: 800;
  letter-spacing: -0.02em;
}

.qa-preview-hero {
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(12, 67, 130, 0.14);
}

.qa-preview-file {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: linear-gradient(180deg, rgba(10, 108, 255, 0.08), rgba(10, 108, 255, 0.03));
}

.qa-preview-ic {
  color: rgba(10, 108, 255, 0.85);
}

.qa-preview-name {
  display: block;
  color: rgba(10, 31, 55, 0.92);
}

.qa-preview-sub {
  margin: 4px 0 0;
  color: rgba(10, 31, 55, 0.62);
  font-size: 0.9rem;
}

.qa-preview-meta {
  margin-top: 14px;
  display: grid;
  gap: 10px;
}

.qa-meta-row {
  display: grid;
  grid-template-columns: 90px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}

.qa-meta-k {
  color: rgba(10, 31, 55, 0.58);
  font-size: 0.86rem;
}

.qa-meta-v {
  color: rgba(10, 31, 55, 0.86);
  word-break: break-word;
}

.qa-meta-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.qa-meta-muted {
  color: rgba(10, 31, 55, 0.5);
}

.qa-preview-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.qa-preview-empty {
  margin: 0;
  color: rgba(10, 31, 55, 0.62);
}
</style>
