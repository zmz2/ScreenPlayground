<template>
  <section class="automation-list">
    <header class="automation-list__header">
      <div>
        <p class="list-label">Saved Rules</p>
        <h3>Automation List</h3>
      </div>
      <button class="ghost-btn" data-testid="smart-view-automation-log" type="button" @click="$emit('view-log')">Run Log</button>
    </header>

    <article v-if="items.length === 0" class="automation-empty">No saved rules yet.</article>

    <article v-for="item in items" :key="item.id" class="automation-item">
      <div class="automation-item__top">
        <div>
          <p class="automation-name">{{ item.name || item.trigger }}</p>
          <p class="automation-trigger">{{ item.trigger }}</p>
        </div>
        <button
          class="toggle-btn"
          :class="{ active: item.enabled }"
          :data-testid="`smart-toggle-automation-${item.id}`"
          type="button"
          @click="$emit('toggle', item.id)"
        >
          {{ item.enabled ? 'Enabled' : 'Paused' }}
        </button>
      </div>
      <p v-if="item.conditions?.length" class="automation-line">Conditions: {{ item.conditions.join(' / ') }}</p>
      <p class="automation-line">Actions: {{ item.actions.join(' / ') }}</p>
      <div class="automation-meta">
        <span v-if="item.category" class="category-tag" :class="`category-${item.category}`">{{ categoryLabel(item.category) }}</span>
        <span>Priority {{ item.priority || 5 }}</span>
        <span v-if="item.overrideSilentWindow" class="override-badge">Override Quiet Hours</span>
        <span>{{ item.lastRunLabel || 'Not executed yet' }}</span>
      </div>
    </article>
  </section>
</template>

<script setup>
  defineProps({
    items: {
      type: Array,
      default: () => [],
    },
  })

  defineEmits(['toggle', 'view-log'])

  function categoryLabel (category) {
    const labels = {
      emergency: 'Emergency',
      weather: 'Weather',
      care: 'Care',
      energy: 'Energy',
      lifestyle: 'Lifestyle',
    }
    return labels[category] || category
  }
</script>

<style scoped>
.automation-list {
  border-radius: 28px;
  padding: 22px;
  background: linear-gradient(180deg, rgba(247, 247, 252, 0.97), rgba(238, 239, 247, 0.96));
  border: 1px solid rgba(51, 61, 117, 0.12);
  display: grid;
  gap: 14px;
}

.automation-list__header,
.automation-item__top,
.automation-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.list-label {
  margin: 0 0 6px;
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(60, 70, 122, 0.68);
}

h3 {
  margin: 0;
}

.ghost-btn,
.toggle-btn {
  border: 0;
  border-radius: 999px;
  padding: 10px 14px;
  font: inherit;
  cursor: pointer;
}

.ghost-btn {
  background: rgba(67, 77, 130, 0.12);
  color: #3f4a87;
}

.toggle-btn {
  background: rgba(67, 77, 130, 0.1);
  color: #3f4a87;
}

.toggle-btn.active {
  background: #3f4a87;
  color: #fff;
}

.automation-item,
.automation-empty {
  border-radius: 20px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(51, 61, 117, 0.1);
}

.automation-name,
.automation-trigger,
.automation-line,
.automation-meta {
  margin: 0;
}

.automation-name {
  font-weight: 700;
}

.automation-trigger,
.automation-line,
.automation-meta {
  margin-top: 8px;
  color: rgba(45, 50, 76, 0.76);
}

.automation-meta {
  font-size: 0.88rem;
}

.category-tag {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.78rem;
  font-weight: 500;
}

.category-emergency {
  background: rgba(220, 53, 69, 0.12);
  color: #dc3545;
}

.category-weather {
  background: rgba(0, 123, 255, 0.12);
  color: #007bff;
}

.category-care {
  background: rgba(40, 167, 69, 0.12);
  color: #28a745;
}

.category-energy {
  background: rgba(255, 193, 7, 0.18);
  color: #856404;
}

.category-lifestyle {
  background: rgba(111, 66, 193, 0.12);
  color: #6f42c1;
}

.override-badge {
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(255, 87, 34, 0.12);
  color: #ff5722;
  font-size: 0.76rem;
  font-weight: 500;
}
</style>
