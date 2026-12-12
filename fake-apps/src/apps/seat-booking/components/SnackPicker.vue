<template>
  <div class="snack-grid" data-testid="seat-snack-grid">
    <article v-for="snack in options" :key="snack.id" class="snack-card">
      <div>
        <div class="snack-head">
          <strong>{{ snack.name }}</strong>
          <span>{{ snack.tag }}</span>
        </div>
        <p>{{ snack.desc }}</p>
      </div>
      <div class="snack-foot">
        <b>¥{{ snack.price }}</b>
        <div class="stepper">
          <button type="button" @click="$emit('remove', snack.id)">-</button>
          <span>{{ qtyMap[snack.id] || 0 }}</span>
          <button class="plus" type="button" @click="$emit('add', snack.id)">+</button>
        </div>
      </div>
    </article>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    options: {
      type: Array,
      default: () => [],
    },
    selected: {
      type: Array,
      default: () => [],
    },
  })

  defineEmits(['add', 'remove'])

  const qtyMap = computed(() => props.selected.reduce((acc, item) => {
    acc[item.id] = item.qty
    return acc
  }, {}))
</script>

<style scoped>
.snack-grid {
  display: grid;
  gap: 12px;
}

.snack-card {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 14px;
  border-radius: 18px;
  background: rgba(255, 247, 232, 0.06);
  border: 1px solid rgba(255, 223, 172, 0.1);
}

.snack-head {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #fff3df;
}

.snack-head span,
.snack-card p {
  color: rgba(255, 240, 221, 0.66);
  font-size: 12px;
  margin: 0;
}

.snack-foot {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  min-width: 108px;
}

.snack-foot b {
  color: #ffd19a;
}

.stepper {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 999px;
  background: rgba(255, 247, 232, 0.08);
}

.stepper button {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 999px;
  background: rgba(255, 247, 232, 0.12);
  color: #fff4df;
  cursor: pointer;
}

.stepper button.plus {
  background: linear-gradient(135deg, #ffba72, #d86a33);
  color: #30160e;
}
</style>
