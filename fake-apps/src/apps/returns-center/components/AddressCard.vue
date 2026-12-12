<template>
  <article class="address-card" :class="{ 'is-default': address.isDefault }">
    <div class="card-header">
      <div class="warehouse-name">
        <span class="icon">&#127970;</span>
        <strong>{{ address.warehouseName }}</strong>
      </div>
      <span v-if="address.isDefault" class="default-badge">Default</span>
    </div>

    <div class="card-body">
      <div class="info-row">
        <span class="label">Contact</span>
        <span>{{ address.contactName }}</span>
      </div>
      <div class="info-row">
        <span class="label">Phone</span>
        <span>{{ address.contactPhone }}</span>
      </div>
      <div class="info-row">
        <span class="label">Address</span>
        <span>{{ address.province }}{{ address.city }}{{ address.district }}{{ address.detail }}</span>
      </div>
      <div v-if="address.zipCode" class="info-row">
        <span class="label">Zip</span>
        <span>{{ address.zipCode }}</span>
      </div>
    </div>

    <div class="card-footer">
      <div class="return-count">
        <span class="count-number">{{ address.returnCount }}</span>
        <span class="count-label">Linked Returns</span>
      </div>
      <div class="card-actions">
        <slot name="actions" />
      </div>
    </div>
  </article>
</template>

<script setup>
  defineProps({
    address: {
      type: Object,
      required: true,
    },
  })
</script>

<style scoped>
.address-card {
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.address-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 20px 48px rgba(23, 50, 75, 0.12);
}

.address-card.is-default {
  border-color: rgba(42, 111, 210, 0.3);
  background: linear-gradient(135deg, rgba(42, 111, 210, 0.04), rgba(255, 255, 255, 0.95));
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px 12px;
  border-bottom: 1px solid rgba(23, 50, 75, 0.08);
}

.warehouse-name {
  display: flex;
  align-items: center;
  gap: 10px;
}

.warehouse-name .icon {
  font-size: 20px;
}

.warehouse-name strong {
  font-size: 16px;
}

.default-badge {
  padding: 4px 10px;
  border-radius: 999px;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
}

.card-body {
  padding: 12px 20px;
}

.info-row {
  display: flex;
  padding: 6px 0;
  font-size: 13px;
}

.info-row .label {
  width: 70px;
  color: #6b8092;
  flex-shrink: 0;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px 16px;
  border-top: 1px solid rgba(23, 50, 75, 0.08);
}

.return-count {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.count-number {
  font-size: 22px;
  font-weight: 700;
  color: #2a6fd2;
}

.count-label {
  font-size: 11px;
  color: #6b8092;
}

.card-actions {
  display: flex;
  gap: 8px;
}
</style>
