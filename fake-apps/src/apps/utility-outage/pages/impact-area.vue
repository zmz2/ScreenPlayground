<template>
  <UtilityOutageShell title="Impact Zone">
    <v-row class="mt-2" dense>
      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Current Work Order
            <span class="sub">Impact Asset Association</span>
          </v-card-title>
          <v-card-text v-if="store.selectedTicket">
            <div class="ticket">
              <div class="id mono">{{ store.selectedTicket.id }}</div>
              <div class="ttl">{{ store.selectedTicket.title }}</div>
              <div class="meta">
                <UoStatusPill :status="store.selectedTicket.status" />
                <span class="pill">{{ store.selectedTicket.utility }}</span>
                <span class="pill">{{ store.selectedTicket.severity }}</span>
              </div>
              <div class="loc muted">{{ store.selectedTicket.location }}</div>
            </div>

            <v-divider class="my-4" />

            <div class="statbox">
              <div class="k">Associated Assets</div>
              <div class="v">
                <span v-if="store.impactedAssetsForSelected.length > 0" class="mono">{{ store.impactedAssetsForSelected.length }} items</span>
                <span v-else class="muted">Not Associated</span>
              </div>
              <div class="h">Impact Load {{ Math.round(store.impactedStatsForSelected.loadKw) }}kW</div>
            </div>

            <div class="hint">
              Select devices from asset list to associate with current Work Order. Statistics calculated in real-time.
            </div>
          </v-card-text>
          <v-card-text v-else class="empty">Please select a Work Order on the Work Order page first.</v-card-text>
        </v-card>

        <v-card class="uo-card mt-2" rounded="xl">
          <v-card-title class="uo-title">
            Impact Templates
            <span class="sub">Quick Apply Combinations</span>
          </v-card-title>
          <v-card-text>
            <div class="templates">
              <button
                v-for="tmpl in store.impactTemplates"
                :key="tmpl.id"
                :class="['tmpl', { active: store.impactDraft.templateId === tmpl.id }]"
                type="button"
                @click="applyTemplate(tmpl.id)"
              >
                <div class="top">
                  <div class="nm">{{ tmpl.name }}</div>
                  <div class="mono muted">{{ tmpl.id }}</div>
                </div>
                <div class="meta">
                  <span class="pill">{{ tmpl.asset_ids.length }} devices</span>
                  <span class="pill">Click to Apply</span>
                </div>
              </button>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <UoAssetTree
          :assets="store.assets"
          :selected-asset-ids="store.impactDraft.selectedAssetIds"
          @clear-all="store.clearAllAssets()"
          @select-all="store.selectAllAssets()"
          @update:selected-asset-ids="toggleAssetSelection"
        />

        <v-card class="uo-card mt-2" rounded="xl">
          <v-card-title class="uo-title">
            Statistics Preview & Association
            <span class="sub">Associate assets to Work Order after selection</span>
          </v-card-title>
          <v-card-text>
            <div class="preview-grid">
              <div class="preview-item">
                <div class="k">Selected Devices</div>
                <div class="v">{{ draftStats.count }}</div>
              </div>
              <div class="preview-item">
                <div class="k">Total Load</div>
                <div class="v">{{ Math.round(draftStats.loadKw) }}kW</div>
              </div>
              <div class="preview-item">
                <div class="k">Critical Equipment</div>
                <div class="v critical">{{ draftStats.byPriority['Critical'] || 0 }}</div>
              </div>
              <div class="preview-item">
                <div class="k">Important Equipment</div>
                <div class="v important">{{ draftStats.byPriority['Important'] || 0 }}</div>
              </div>
            </div>

            <div class="chips">
              <v-chip
                v-for="(n, k) in draftStats.byType"
                :key="`t-${k}`"
                class="chip"
                size="small"
                variant="tonal"
              >
                {{ k }} {{ n }}
              </v-chip>
            </div>

            <div class="cta">
              <v-btn
                class="uo-btn"
                color="warning"
                :disabled="draftStats.count === 0 || saving"
                :loading="saving"
                variant="flat"
                @click="handleAssociate"
              >
                <v-icon v-if="!saving" icon="mdi-link-variant" start />
                {{ saving ? 'Associating...' : 'Associate to Work Order' }}
              </v-btn>
              <v-btn class="uo-btn" :to="`/apps/utility-outage/dispatch`" variant="tonal">
                <v-icon icon="mdi-truck-fast-outline" start />
                Next: Dispatch
              </v-btn>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Operation Guide
            <span class="sub">Hierarchical Tree + List Selection</span>
          </v-card-title>
          <v-card-text>
            <div class="tips">
              <div class="tip">1. Use hierarchical tree to browse assets, expand areas to view devices.</div>
              <div class="tip">2. Click device checkboxes to select, multi-select supported.</div>
              <div class="tip">3. Can apply templates to quickly select common combinations.</div>
              <div class="tip">4. Click "Associate to Work Order" to save selection results.</div>
            </div>
          </v-card-text>
        </v-card>

        <v-card class="uo-card mt-2" rounded="xl">
          <v-card-title class="uo-title">
            Glossary
            <span class="sub">Must Read for New Users</span>
          </v-card-title>
          <v-card-text>
            <div class="glossary">
              <div class="gl-item">
                <div class="gl-term">Impact Assets</div>
                <div class="gl-def">Devices/users affected by Fault Outage, including hospitals, IDC, residential areas and other critical facilities.</div>
              </div>
              <div class="gl-item">
                <div class="gl-term">Priority</div>
                <div class="gl-def">Asset importance levels: Critical (Hospital/IDC), Important (School/Government), General (Residential/Commercial).</div>
              </div>
              <div class="gl-item">
                <div class="gl-term">Impact Templates</div>
                <div class="gl-def">Preset asset combinations for quickly selecting common configurations, improving selection efficiency.</div>
              </div>
              <div class="gl-item">
                <div class="gl-term">Load (kW)</div>
                <div class="gl-def">Asset power consumption for assessing outage impact and post-restoration grid load.</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </UtilityOutageShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import UoAssetTree from '@/apps/utility-outage/components/UoAssetTree.vue'
  import UoStatusPill from '@/apps/utility-outage/components/UoStatusPill.vue'
  import UtilityOutageShell from '@/apps/utility-outage/components/UtilityOutageShell.vue'
  import { useUtilityOutageStore } from '@/apps/utility-outage/stores/utilityOutage'

  const store = useUtilityOutageStore()
  store.bootstrap()

  onMounted(() => {
    store.viewImpactArea()
  })

  const saving = ref(false)

  function toggleAssetSelection (assetId) {
    store.toggleAssetSelection(assetId)
  }

  function applyTemplate (templateId) {
    store.applyTemplate(templateId)
  }

  function debounce (fn, delay = 600) {
    let timer = null
    return (...args) => {
      if (timer) return
      fn(...args)
      timer = setTimeout(() => {
        timer = null
      }, delay)
    }
  }

  const handleAssociate = debounce(() => {
    if (saving.value) return
    saving.value = true
    store.associateAssetsToTicket({ linkToSelected: true })
    setTimeout(() => {
      saving.value = false
    }, 500)
  })

  const draftStats = computed(() => {
    const selectedIds = store.impactDraft.selectedAssetIds || []
    const selected = store.assets.filter(a => selectedIds.includes(a.id))
    const byType = selected.reduce((acc, a) => {
      acc[a.type] = (acc[a.type] || 0) + 1
      return acc
    }, {})
    const byPriority = selected.reduce((acc, a) => {
      acc[a.priority] = (acc[a.priority] || 0) + 1
      return acc
    }, {})
    const loadKw = selected.reduce((sum, a) => sum + (Number(a.loadKw) || 0), 0)
    return { count: selected.length, loadKw, byType, byPriority }
  })
</script>

<style scoped>
.uo-card {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(8, 12, 22, 0.66);
  backdrop-filter: blur(10px);
}

.uo-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 950;
  letter-spacing: -0.02em;
}

.sub {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 650;
  font-size: 0.85rem;
}

.ticket .id {
  font-size: 1.05rem;
}

.ticket .ttl {
  margin-top: 6px;
  font-weight: 950;
  letter-spacing: -0.02em;
  font-size: 1.1rem;
}

.meta {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}

.pill {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.45);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 0.78rem;
  font-weight: 800;
  color: rgba(226, 232, 240, 0.8);
}

.loc {
  margin-top: 8px;
  font-weight: 650;
}

.muted { color: rgba(226, 232, 240, 0.72); }

.statbox {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 12px;
  background: rgba(10, 18, 33, 0.45);
}

.statbox .k {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 750;
  font-size: 0.82rem;
}

.statbox .v {
  margin-top: 6px;
  font-weight: 950;
}

.statbox .h {
  margin-top: 6px;
  color: rgba(226, 232, 240, 0.62);
  font-size: 0.78rem;
  font-weight: 650;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-weight: 850;
}

.hint {
  margin-top: 10px;
  color: rgba(226, 232, 240, 0.66);
  font-size: 0.82rem;
  font-weight: 650;
  line-height: 1.5;
}

.templates {
  display: grid;
  gap: 10px;
}

.tmpl {
  text-align: left;
  width: 100%;
  border-radius: 16px;
  padding: 14px 14px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  background: rgba(6, 10, 18, 0.55);
  transition: transform 120ms ease, border-color 120ms ease;
  min-height: 72px;
  cursor: pointer;
}

.tmpl:hover {
  transform: translateY(-1px);
  border-color: rgba(255, 210, 74, 0.22);
}

.tmpl.active {
  border-color: rgba(30, 227, 255, 0.4);
  background: rgba(30, 227, 255, 0.08);
}

.top {
  display: grid;
  gap: 4px;
}

.nm {
  font-weight: 900;
  font-size: 0.95rem;
}

.preview-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 12px;
}

.preview-item {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 14px;
  background: rgba(10, 18, 33, 0.45);
  text-align: center;
}

.preview-item .k {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 750;
  font-size: 0.82rem;
}

.preview-item .v {
  margin-top: 6px;
  font-weight: 950;
  font-size: 1.25rem;
  letter-spacing: -0.02em;
}

.preview-item .v.critical {
  color: rgba(255, 115, 89, 0.9);
}

.preview-item .v.important {
  color: rgba(255, 210, 74, 0.9);
}

.chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.chip {
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.cta {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.uo-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.52);
  font-weight: 850;
  min-height: 44px;
  min-width: 80px;
  font-size: 0.9rem;
}

.tips {
  display: grid;
  gap: 10px;
}

.tip {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 10px 12px;
  background: linear-gradient(180deg, rgba(255, 210, 74, 0.06), rgba(10, 18, 33, 0.4));
  font-weight: 700;
  color: rgba(226, 232, 240, 0.82);
  line-height: 1.5;
}

.glossary {
  display: grid;
  gap: 8px;
}

.gl-item {
  border: 1px solid rgba(255, 255, 255, 0.10);
  border-radius: 14px;
  padding: 8px 12px;
  background: rgba(10, 18, 33, 0.4);
}

.gl-term {
  font-weight: 900;
  font-size: 0.85rem;
  color: rgba(30, 227, 255, 0.9);
  margin-bottom: 4px;
}

.gl-def {
  font-size: 0.78rem;
  font-weight: 650;
  color: rgba(226, 232, 240, 0.72);
  line-height: 1.45;
}

.empty {
  color: rgba(226, 232, 240, 0.6);
  font-size: 0.86rem;
  font-weight: 650;
  padding: 10px 2px;
}
</style>
