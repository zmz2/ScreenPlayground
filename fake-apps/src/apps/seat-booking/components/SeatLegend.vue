<template>
  <div class="legend-bar" data-testid="seat-legend">
    <div class="legend-group">
      <span class="legend-item"><i class="swatch available" />Available</span>
      <span class="legend-desc">Can purchase</span>
    </div>
    <div class="legend-group">
      <span class="legend-item"><i class="swatch premium" />Premium</span>
      <span class="legend-desc">Extra charge</span>
    </div>
    <div class="legend-group">
      <span class="legend-item"><i class="swatch selected" />Selected</span>
      <span class="legend-desc">Locked</span>
    </div>
    <div class="legend-group">
      <span class="legend-item"><i class="swatch sold" />Sold</span>
      <span class="legend-desc">Unavailable</span>
    </div>
  </div>
</template>

<style scoped>
.legend-bar {
  display: flex;
  gap: 18px;
  flex-wrap: wrap;
  padding: 12px 16px;
  border-radius: 16px;
  background: rgba(255, 247, 232, 0.08);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: rgba(255, 244, 228, 0.88);
  font-size: 15px;
  font-weight: 600;
}

.legend-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.legend-desc {
  font-size: 14px;
  color: rgba(255, 239, 218, 0.65);
}

.swatch {
  width: 18px;
  height: 18px;
  border-radius: 5px;
  display: inline-block;
}

.available {
  background: #5878a7;
}

.premium {
  background: linear-gradient(135deg, #d4a855, #a07830);
}

.selected {
  background: linear-gradient(135deg, #ffb84d, #e86a20);
}

.sold {
  background: #493b40;
}
</style>
