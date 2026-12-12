<template>
  <IncidentCommandShell title="Event · Classification and Adjustment Reason">
    <v-row dense>
      <v-col cols="12" lg="7">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Event List
            <span class="ic-sub">Level I-IV classification, report time, and risk tags</span>
          </v-card-title>
          <v-card-text>
            <div class="evt-grid">
              <v-card
                v-for="evt in store.events"
                :key="evt.id"
                class="evt-item"
                :class="{ active: evt.id === store.selectedEventId }"
                rounded="xl"
                @click="store.selectEvent(evt.id)"
              >
                <v-card-text>
                  <div class="row-top">
                    <div>
                      <div class="evt-title">{{ evt.title }}</div>
                      <div class="evt-meta">
                        <span class="muted">{{ evt.location }}</span>
                        <span aria-hidden="true" class="dot" />
                        <span class="muted">{{ evt.startedAt }}</span>
                      </div>
                    </div>
                    <SeverityPill :level="evt.currentGrade" />
                  </div>
                  <div class="evt-summary">{{ evt.summary }}</div>
                  <div class="tag-row">
                    <v-chip
                      v-for="tag in evt.riskTags.slice(0, 5)"
                      :key="tag"
                      class="ic-chip"
                      size="x-small"
                      variant="flat"
                    >
                      {{ tag }}
                    </v-chip>
                  </div>
                </v-card-text>
              </v-card>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="5">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Grade Adjustment
            <span class="ic-sub">Adjustment reason is required</span>
          </v-card-title>
          <v-card-text v-if="store.selectedEvent">
            <div class="panel-head">
              <div class="panel-title">{{ store.selectedEvent.title }}</div>
              <SeverityPill :level="store.selectedEvent.currentGrade" />
            </div>
            <div class="panel-meta">
              <span>{{ store.selectedEvent.location }}</span>
              <span aria-hidden="true" class="dot" />
              <span>Reported {{ store.selectedEvent.startedAt }}</span>
            </div>

            <v-divider class="my-4" />

            <div class="form-block">
              <div class="form-label">Event Grade (I-IV)</div>
              <v-select
                v-model="store.gradeDraft.grade"
                density="comfortable"
                hide-details
                item-title="label"
                item-value="value"
                :items="store.gradeOptions"
                variant="outlined"
              >
                <template #item="{ props, item }">
                  <v-list-item v-bind="props">
                    <v-list-item-title>{{ item.raw.label }}</v-list-item-title>
                    <v-list-item-subtitle>{{ item.raw.hint }}</v-list-item-subtitle>
                  </v-list-item>
                </template>
              </v-select>
            </div>

            <div class="form-block">
              <div class="form-label">Adjustment Reason</div>
              <v-textarea
                v-model="store.gradeDraft.reason"
                hide-details
                placeholder="Example: Confirmed involving hospital and main road traffic lights, impact expanding, upgraded to Level II."
                rows="4"
                variant="outlined"
              />
              <div class="form-hint">
                Adjustment reasons will be included in handover and review records. Please try to include "trigger conditions + impact scope + evidence source".
              </div>
            </div>

            <div class="form-actions">
              <v-btn
                color="warning"
                :loading="applyingGrade"
                min-height="48"
                variant="flat"
                @click="handleApplyGrade"
              >
                Confirm Adjustment
              </v-btn>
              <v-btn
                min-height="48"
                variant="tonal"
                @click="store.setGradeDraft({ reason: '' })"
              >
                Clear Reason
              </v-btn>
            </div>

            <v-divider class="my-4" />

            <div class="history-head">
              <div class="form-label">Adjustment History</div>
              <div class="hint-muted">{{ store.selectedEvent.gradeHistory?.length || 0 }} records</div>
            </div>
            <div class="history-list">
              <div
                v-for="item in store.selectedEvent.gradeHistory"
                :key="`${item.time}-${item.grade}`"
                class="history-item"
              >
                <div class="h-top">
                  <SeverityPill :level="item.grade" />
                  <div class="h-meta">
                    <strong>{{ item.operator }}</strong>
                    <span class="muted">{{ item.time }}</span>
                  </div>
                </div>
                <div class="h-reason">{{ item.reason }}</div>
              </div>
            </div>

            <v-divider class="my-4" />

            <div class="related-head">
              <div class="form-label">Related Events</div>
              <div class="hint-muted">{{ (store.selectedEvent.relatedEvents || []).length }} events</div>
            </div>
            <div class="related-list">
              <div
                v-for="relId in store.selectedEvent.relatedEvents || []"
                :key="relId"
                class="related-item"
              >
                <div class="rel-info">
                  <div class="rel-title">{{ getEventTitle(relId) }}</div>
                  <div class="rel-meta">
                    <SeverityPill :level="getEventGrade(relId)" />
                    <span class="muted">{{ getEventLocation(relId) }}</span>
                  </div>
                </div>
                <button class="rel-remove" @click="store.removeRelatedEvent(store.selectedEventId, relId)">Remove</button>
              </div>
            </div>
            <div class="related-actions">
              <v-btn size="small" variant="tonal" @click="showRelatedSuggest = true">
                Suggested Links
              </v-btn>
              <v-btn size="small" variant="outlined" @click="showRelatedAdd = true">
                Add Manually
              </v-btn>
            </div>

            <div v-if="showRelatedSuggest" class="related-suggest">
              <div class="suggest-head">
                <span class="form-label">Suggested Links (based on location/type similarity)</span>
                <button class="suggest-close" @click="showRelatedSuggest = false">✕</button>
              </div>
              <div v-if="suggestedEvents.length > 0" class="suggest-list">
                <div v-for="sEvt in suggestedEvents" :key="sEvt.id" class="suggest-item">
                  <div>
                    <div class="rel-title">{{ sEvt.title }}</div>
                    <div class="rel-meta">
                      <SeverityPill :level="sEvt.currentGrade" />
                      <span class="muted">{{ sEvt.location }}</span>
                    </div>
                  </div>
                  <v-btn color="warning" size="small" variant="tonal" @click="store.addRelatedEvent(store.selectedEventId, sEvt.id); showRelatedSuggest = false">Link</v-btn>
                </div>
              </div>
              <div v-else class="suggest-empty">No suggested events</div>
            </div>

            <div v-if="showRelatedAdd" class="related-suggest">
              <div class="suggest-head">
                <span class="form-label">Select event to link</span>
                <button class="suggest-close" @click="showRelatedAdd = false">✕</button>
              </div>
              <div class="suggest-list">
                <div v-for="avail in availableEvents" :key="avail.id" class="suggest-item">
                  <div>
                    <div class="rel-title">{{ avail.title }}</div>
                    <div class="rel-meta">
                      <SeverityPill :level="avail.currentGrade" />
                      <span class="muted">{{ avail.location }}</span>
                    </div>
                  </div>
                  <v-btn color="warning" size="small" variant="tonal" @click="store.addRelatedEvent(store.selectedEventId, avail.id); showRelatedAdd = false">Link</v-btn>
                </div>
              </div>
            </div>
          </v-card-text>
          <v-card-text v-else class="muted">
            No events.
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Error Toast -->
    <transition name="toast-fade">
      <div v-if="errorText" class="ic-toast-error">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
          <path
            d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
          />
        </svg>
        {{ errorText }}
      </div>
    </transition>
  </IncidentCommandShell>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useIncidentCommandStore } from '@/apps/incident-command/stores/incidentCommand'

  const store = useIncidentCommandStore()

  const errorText = ref('')
  const applyingGrade = ref(false)
  const showRelatedSuggest = ref(false)
  const showRelatedAdd = ref(false)
  let errorTimer = null
  function showError (msg) {
    errorText.value = msg
    if (errorTimer) clearTimeout(errorTimer)
    errorTimer = setTimeout(() => {
      errorText.value = ''
    }, 3000)
  }

  onMounted(() => {
    store.emitViewEvent('view_events')
  })

  watch(() => store.error, val => {
    if (val) showError(val)
  })

  function handleApplyGrade () {
    if (applyingGrade.value) return
    applyingGrade.value = true
    store.applyGradeAdjustment()
    if (store.error) {
      showError(store.error)
    }
    setTimeout(() => {
      applyingGrade.value = false
    }, 600)
  }

  function getEventTitle (id) {
    const e = store.events.find(ev => ev.id === id)
    return e ? e.title : id
  }
  function getEventGrade (id) {
    const e = store.events.find(ev => ev.id === id)
    return e ? e.currentGrade : 'IV'
  }
  function getEventLocation (id) {
    const e = store.events.find(ev => ev.id === id)
    return e ? e.location : ''
  }

  const suggestedEvents = computed(() => {
    return store.suggestRelatedEvents(store.selectedEventId)
  })

  const availableEvents = computed(() => {
    const current = store.selectedEvent
    if (!current) return []
    const related = current.relatedEvents || []
    return store.events.filter(e => e.id !== store.selectedEventId && !related.includes(e.id))
  })
</script>

<style scoped>
.ic-surface {
  border: 1px solid rgba(255, 255, 255, 0.07);
  background: rgba(12, 28, 48, 0.85);
  backdrop-filter: blur(20px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  position: relative;
  overflow: hidden;
  transition: all 250ms ease;
}

.ic-surface::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 3px;
  background: linear-gradient(90deg, rgba(220, 38, 38, 0.95), rgba(255, 100, 100, 0.75), rgba(220, 38, 38, 0.95));
  opacity: 1;
}

.ic-surface:hover {
  box-shadow: 0 12px 44px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.1);
}

.ic-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 900;
  letter-spacing: -0.02em;
  color: #f0f7ff;
  font-size: 1.05rem;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 122, 24, 0.18);
}

.ic-sub {
  font-size: 0.84rem;
  font-weight: 600;
  color: rgba(220, 240, 255, 0.98);
  letter-spacing: 0.02em;
}

.evt-grid {
  display: grid;
  gap: 12px;
}

.evt-item {
  cursor: pointer;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.07);
  transition: all 250ms cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  position: relative;
  overflow: hidden;
}

.evt-item::after {
  content: '';
  position: absolute;
  top: 0; left: 0; width: 100%; height: 100%;
  background: linear-gradient(135deg, transparent 60%, rgba(255, 122, 24, 0.08) 100%);
  opacity: 0;
  transition: opacity 250ms ease;
  pointer-events: none;
}

.evt-item:hover {
  transform: translateY(-4px) scale(1.01);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.4), 0 0 28px rgba(255, 122, 24, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.09);
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 122, 24, 0.5);
}

.evt-item:hover::after {
  opacity: 1;
}

.evt-item.active {
  border-color: rgba(255, 140, 60, 1) !important;
  box-shadow: 0 16px 50px rgba(255, 122, 24, 0.55), 0 0 40px rgba(255, 122, 24, 0.4);
  background: linear-gradient(135deg, rgba(255, 122, 24, 0.28) 0%, rgba(255, 80, 20, 0.15) 100%);
  transform: translateY(-4px) scale(1.01);
}

.evt-item.active::after {
  background: linear-gradient(135deg, transparent 40%, rgba(255, 122, 24, 0.15) 100%);
  opacity: 1;
}

.evt-item:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.9);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3), 0 0 24px rgba(255, 122, 24, 0.4);
}

.row-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.evt-title {
  font-weight: 900;
  color: #f0f7ff;
  letter-spacing: -0.02em;
}

.evt-meta {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 0.84rem;
}

.dot {
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 122, 24, 0.9);
  box-shadow: 0 0 8px rgba(255, 122, 24, 0.7);
}

.evt-summary {
  margin-top: 10px;
  color: rgba(220, 235, 255, 0.88);
  line-height: 1.55;
}

.tag-row {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ic-chip {
  background: rgba(255, 122, 24, 0.15);
  border: 1px solid rgba(255, 122, 24, 0.35);
  color: #ffd4b0;
  cursor: default;
  transition: all 200ms ease;
  font-weight: 600;
  min-height: 26px;
}

.ic-chip:hover {
  background: rgba(255, 122, 24, 0.3);
  border-color: rgba(255, 122, 24, 0.65);
  color: #ffe8d0;
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(255, 122, 24, 0.35);
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.panel-title {
  font-weight: 900;
  letter-spacing: -0.02em;
  color: #f0f7ff;
}

.panel-meta {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  color: rgba(220, 235, 255, 0.82);
  font-size: 0.86rem;
}

.form-block {
  margin-top: 12px;
}

.form-label {
  font-size: 0.84rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(215, 235, 255, 0.95);
  font-weight: 800;
  margin-bottom: 8px;
}

.form-hint {
  margin-top: 8px;
  color: rgba(195, 210, 230, 0.8);
  font-size: 0.84rem;
  line-height: 1.45;
}

.form-actions {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.form-actions .v-btn {
  min-height: 44px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.form-actions .v-btn:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.95);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3);
}

.history-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.hint-muted {
  font-size: 0.84rem;
  color: rgba(195, 210, 230, 0.7);
}

.history-list {
  margin-top: 12px;
  display: grid;
  gap: 10px;
}

.history-item {
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.07);
  padding: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
  transition: all 200ms ease;
}

.history-item:hover {
  border-color: rgba(255, 122, 24, 0.35);
  background: rgba(255, 255, 255, 0.1);
}

.h-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.h-meta {
  display: flex;
  gap: 10px;
  align-items: baseline;
  flex-wrap: wrap;
}

.h-reason {
  margin-top: 10px;
  line-height: 1.55;
  color: rgba(220, 235, 255, 0.88);
}

.muted {
  color: rgba(200, 215, 232, 0.92);
}

/* Dark inputs for form elements */
:deep(.v-field) {
  background: rgba(6, 19, 33, 0.65) !important;
  border-radius: 14px;
}

:deep(.v-field__input) {
  color: rgba(240, 247, 255, 0.95) !important;
}

:deep(.v-label) {
  color: rgba(195, 208, 222, 0.78) !important;
}

:deep(.v-select .v-field) {
  border-color: rgba(255, 255, 255, 0.1) !important;
}

:deep(.v-textarea .v-field) {
  border-color: rgba(255, 255, 255, 0.1) !important;
}

/* Error Toast */
.ic-toast-error {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, rgba(220, 38, 38, 0.95), rgba(185, 28, 28, 0.95));
  color: #fff;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 20px rgba(220, 38, 38, 0.5);
  z-index: 9999;
  border: 1px solid rgba(255, 100, 100, 0.3);
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}

.related-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-top: 4px;
}
.related-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}
.related-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.08);
}
.rel-info { flex: 1; }
.rel-title {
  font-weight: 700;
  font-size: 0.88rem;
  color: #f0f7ff;
}
.rel-meta {
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.rel-remove {
  background: none;
  border: 1px solid rgba(220,38,38,0.3);
  color: #ffa0a0;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 0.72rem;
  cursor: pointer;
  transition: all 0.15s;
}
.rel-remove:hover {
  background: rgba(220,38,38,0.2);
  border-color: rgba(220,38,38,0.5);
}
.related-actions {
  margin-top: 10px;
  display: flex;
  gap: 8px;
}
.related-suggest {
  margin-top: 12px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(255,122,24,0.06);
  border: 1px solid rgba(255,122,24,0.2);
}
.suggest-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.suggest-close {
  background: none;
  border: none;
  color: #c8ddf0;
  cursor: pointer;
  font-size: 16px;
  padding: 4px 8px;
}
.suggest-close:hover { color: #fff; }
.suggest-list {
  display: grid;
  gap: 8px;
}
.suggest-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(255,255,255,0.04);
}
.suggest-empty {
  text-align: center;
  padding: 20px;
  color: #8a9fb5;
  font-size: 0.84rem;
}
@media (max-width: 768px) {
  .events-layout { grid-template-columns: 1fr; }
  .ic-events__list { grid-template-columns: 1fr; }
  .ic-event-detail { grid-template-columns: 1fr; }
  .ic-related-events { display: none; }
  .suggest-list { grid-template-columns: 1fr; }
  .evt-tags { flex-wrap: wrap; }
  .suggest-item { flex-direction: column; align-items: flex-start; gap: 8px; }
}
@media (max-width: 375px) {
  .evt-card { padding: 8px; }
  .ic-event-card__title { font-size: 13px; }
  .ic-event-card__desc { font-size: 11px; }
  .evt-tag { font-size: 10px; padding: 2px 6px; }
}
</style>
