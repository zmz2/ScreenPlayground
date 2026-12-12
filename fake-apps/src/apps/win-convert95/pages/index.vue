<template>
  <WinConvertShell>
    <h1 class="sr-only">Unit Converter 95</h1>

    <!-- Favorites Section -->
    <section class="group-box favorites-box" style="margin-top: 12px;">
      <div class="panel-head compact">
        <div>
          <h2>Favorites</h2>
          <p class="panel-note">Save common unit combinations for quick one-click loading.</p>
        </div>
        <button class="small-btn" type="button" @click="store.addFavorite()">Add to Favorites</button>
      </div>

      <div v-if="store.favorites.length === 0" class="empty-placeholder">
        No favorites yet. Select a unit and click "Add to Favorites".
      </div>
      <div v-else class="favorites-grid">
        <article
          v-for="fav in store.favorites"
          :key="fav.id"
          class="fav-card"
        >
          <div class="fav-card-header">
            <strong>{{ fav.name }}</strong>
            <span class="fav-category">{{ fav.categoryName }}</span>
          </div>
          <div class="fav-card-actions">
            <button class="small-btn" type="button" @click="store.loadFavorite(fav.id)">Load</button>
            <button class="small-btn ghost" type="button" @click="store.removeFavorite(fav.id)">Remove</button>
          </div>
        </article>
      </div>
    </section>

    <!-- Batch Convert Section -->
    <section class="group-box batch-box" style="margin-top: 12px;">
      <div class="panel-head compact">
        <div>
          <h2>Batch Convert</h2>
          <p class="panel-note">Enter multiple values at once for fast batch conversion (comma, semicolon, or newline separated).</p>
        </div>
        <div style="display: flex; gap: 6px;">
          <button class="small-btn" type="button" @click="store.batchConvert()">Start Convert</button>
          <button class="small-btn ghost" type="button" @click="store.clearBatch()">Clear</button>
        </div>
      </div>

      <label class="field-row">
        <span class="field-label">Enter values (per line or separator separated)</span>
        <textarea
          class="batch-textarea"
          placeholder="Example: 10, 20, 30&#10;or:&#10;10&#10;20&#10;30"
          rows="3"
          :value="store.batchInput"
          @input="store.setBatchInput($event.target.value)"
        />
      </label>

      <div v-if="store.batchResults.length > 0" class="batch-results">
        <div class="batch-results-header">
          Total: {{ store.batchResults.length }} items
        </div>
        <article
          v-for="(result, index) in store.batchResults"
          :key="index"
          class="batch-result-item"
          :class="{ 'batch-error': result.error }"
        >
          <span class="batch-input-val">{{ result.input }}</span>
          <span class="batch-arrow">→</span>
          <span class="batch-output-val">{{ result.output }}</span>
        </article>
      </div>
    </section>
  </WinConvertShell>
</template>

<script setup>
  import WinConvertShell from '@/apps/win-convert95/components/WinConvertShell.vue'
  import { useWinConvert95Store } from '@/apps/win-convert95/stores/winConvert95'

  const store = useWinConvert95Store()
</script>

<style scoped>
.favorites-box,
.batch-box {
  border: 1px solid #666;
  box-shadow:
    inset 1px 1px 0 #fff,
    inset -1px -1px 0 #7d7d7d;
  background: #d4d0c8;
  padding: 10px;
}

.empty-placeholder {
  padding: 12px;
  text-align: center;
  color: #3f4f73;
  font-size: 0.85rem;
  border: 1px dashed #8d8d8d;
  background: rgba(255, 255, 255, 0.3);
}

.favorites-grid {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  max-height: 240px;
  overflow: auto;
}

.fav-card {
  border: 1px solid #111;
  background: #fff;
  padding: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.fav-card-header {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.fav-card-header strong {
  font-size: 0.9rem;
  color: #001f7a;
}

.fav-category {
  font-size: 0.75rem;
  color: #3f4f73;
}

.fav-card-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.batch-textarea {
  width: 100%;
  min-height: 60px;
  border: 1px solid #000;
  border-top-color: #555;
  border-left-color: #555;
  border-right-color: #fff;
  border-bottom-color: #fff;
  border-radius: 0;
  padding: 6px;
  background: #fff;
  color: #111;
  font: inherit;
  resize: vertical;
  box-sizing: border-box;
}

.batch-textarea:focus {
  outline: 2px solid #001f7a;
}

.batch-results {
  margin-top: 10px;
  border: 1px solid #8d8d8d;
  background: rgba(255, 255, 255, 0.5);
  max-height: 200px;
  overflow: auto;
}

.batch-results-header {
  padding: 6px 8px;
  background: #c0c0c0;
  font-size: 0.8rem;
  font-weight: 600;
  border-bottom: 1px solid #8d8d8d;
}

.batch-result-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-bottom: 1px solid #e0e0e0;
  font-size: 0.85rem;
}

.batch-result-item:last-child {
  border-bottom: none;
}

.batch-input-val {
  font-weight: 600;
  color: #2c3b66;
  min-width: 60px;
}

.batch-arrow {
  color: #666;
}

.batch-output-val {
  font-weight: 700;
  color: #001f7a;
}

.batch-error {
  background: #fff0f0;
}

.batch-error .batch-output-val {
  color: #bf3f3f;
}

@media (max-width: 900px) {
  .favorites-grid {
    grid-template-columns: 1fr;
  }
}
</style>
