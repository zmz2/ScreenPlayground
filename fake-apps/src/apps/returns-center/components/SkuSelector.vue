<template>
  <div v-if="visible" class="sku-selector-overlay" @click.self="$emit('close')">
    <div class="sku-selector-content">
      <header class="selector-header">
        <h3>Select Exchange Item</h3>
        <button class="close-btn" @click="$emit('close')">&times;</button>
      </header>

      <div class="search-section">
        <input
          v-model="searchText"
          class="search-input"
          placeholder="Search by name or SKU..."
          type="text"
        >
      </div>

      <div class="product-list">
        <article
          v-for="product in filteredProducts"
          :key="product.sku"
          class="product-card"
          :class="{ selected: selectedSku?.sku === product.sku }"
          @click="selectProduct(product)"
        >
          <div class="product-info">
            <strong>{{ product.name }}</strong>
            <p>SKU: {{ product.sku }}</p>
            <p class="price">¥{{ product.price }}</p>
          </div>
          <div class="stock-info">
            <span class="stock-badge" :class="{ 'in-stock': product.stock > 0, 'out-stock': product.stock === 0 }">
              {{ product.stock > 0 ? `Stock: ${product.stock}` : 'Out of stock' }}
            </span>
          </div>
        </article>
      </div>

      <div v-if="selectedSku" class="selected-section">
        <h4>Selected Options</h4>
        <div class="specs-grid">
          <div class="spec-group">
            <label>Color</label>
            <div class="spec-options">
              <button
                v-for="color in selectedSku.colors"
                :key="color"
                class="spec-btn"
                :class="{ active: selectedSpecs.color === color }"
                @click.stop="selectedSpecs.color = color"
              >
                {{ color }}
              </button>
            </div>
          </div>
          <div class="spec-group">
            <label>Size</label>
            <div class="spec-options">
              <button
                v-for="size in selectedSku.sizes"
                :key="size"
                class="spec-btn"
                :class="{ active: selectedSpecs.size === size }"
                @click.stop="selectedSpecs.size = size"
              >
                {{ size }}
              </button>
            </div>
          </div>
        </div>
        <div v-if="priceDiff !== 0" class="price-diff" :class="{ positive: priceDiff > 0, negative: priceDiff < 0 }">
          Price difference: {{ priceDiff > 0 ? 'Buyer pays' : 'Refund to buyer' }} ¥{{ Math.abs(priceDiff) }}
        </div>
      </div>

      <div class="selector-actions">
        <button class="cancel-btn" @click="$emit('close')">Cancel</button>
        <button
          class="confirm-btn"
          :disabled="!canConfirm"
          @click="handleConfirm"
        >
          Confirm Selection
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { faker } from '@faker-js/faker'
  import { computed, reactive, ref, watch } from 'vue'

  const props = defineProps({
    visible: { type: Boolean, default: false },
    originalItem: { type: Object, default: null },
  })

  const emit = defineEmits(['close', 'confirm'])

  const searchText = ref('')
  const selectedSku = ref(null)

  const selectedSpecs = reactive({
    color: '',
    size: '',
  })

  const mockProducts = [
    { name: 'Cloud Run Shoes', sku: 'Shoes-A1B2', price: 299, stock: 50, colors: ['Mist Gray', 'Navy', 'Warm White'], sizes: ['39', '40', '41', '42', '43'] },
    { name: 'Cloud Run Shoes Pro', sku: 'Shoes-A1B3', price: 399, stock: 30, colors: ['Obsidian Black', 'Moss Green'], sizes: ['40', '41', '42'] },
    { name: 'Noise-Canceling Headphones', sku: 'Electronics-X3Y4', price: 599, stock: 20, colors: ['Graphite', 'Cream', 'Lake Blue'], sizes: ['Standard'] },
    { name: 'Constant Temp Kettle', sku: 'Home-H1W2', price: 199, stock: 15, colors: ['Cream White', 'Mist Gold'], sizes: ['1.5L', '2.0L'] },
    { name: 'Lightweight Jacket', sku: 'Shoes-C1D2', price: 459, stock: 0, colors: ['Obsidian Black', 'Moss Green', 'Sand Brown'], sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Eye-Care Desk Lamp', sku: 'Home-L3M4', price: 189, stock: 25, colors: ['Moon White', 'Rock Gray'], sizes: ['Desktop'] },
  ]

  const filteredProducts = computed(() => {
    if (!searchText.value) return mockProducts
    const text = searchText.value.toLowerCase()
    return mockProducts.filter(p =>
      p.name.toLowerCase().includes(text) || p.sku.toLowerCase().includes(text),
    )
  })

  const priceDiff = computed(() => {
    if (!selectedSku.value || !props.originalItem) return 0
    return selectedSku.value.price - props.originalItem.price
  })

  const canConfirm = computed(() => {
    return selectedSku.value && selectedSpecs.color && selectedSpecs.size
  })

  function selectProduct (product) {
    selectedSku.value = product
    selectedSpecs.color = product.colors[0] || ''
    selectedSpecs.size = product.sizes[0] || ''
  }

  function handleConfirm () {
    if (!canConfirm.value) return
    emit('confirm', {
      ...selectedSku.value,
      color: selectedSpecs.color,
      size: selectedSpecs.size,
      priceDiff: priceDiff.value,
    })
  }

  watch(
    () => props.visible,
    val => {
      if (val) {
        searchText.value = ''
        selectedSku.value = null
        selectedSpecs.color = ''
        selectedSpecs.size = ''
      }
    },
  )
</script>

<style scoped>
.sku-selector-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);
  animation: fadeIn 0.2s;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.sku-selector-content {
  background: #fff;
  border-radius: 20px;
  width: 560px;
  max-width: 90vw;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
  animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.selector-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid rgba(23, 50, 75, 0.08);
}

.selector-header h3 {
  margin: 0;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #6b8092;
}

.search-section {
  padding: 16px 20px;
}

.search-input {
  width: 100%;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  font-size: 14px;
  background: #fff;
  outline: none;
}

.search-input:focus {
  border-color: #2a6fd2;
}

.product-list {
  padding: 0 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.product-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-radius: 12px;
  border: 1px solid rgba(23, 50, 75, 0.12);
  cursor: pointer;
  transition: all 0.15s;
}

.product-card:hover {
  border-color: #2a6fd2;
  background: rgba(42, 111, 210, 0.04);
}

.product-card.selected {
  border-color: #2a6fd2;
  background: rgba(42, 111, 210, 0.08);
}

.product-info strong {
  display: block;
  font-size: 14px;
}

.product-info p {
  margin: 2px 0;
  font-size: 12px;
  color: #5f7488;
}

.product-info .price {
  color: #2a6fd2;
  font-weight: 600;
}

.stock-badge {
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}

.stock-badge.in-stock {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.stock-badge.out-stock {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

.selected-section {
  padding: 16px 20px;
  border-top: 1px solid rgba(23, 50, 75, 0.08);
}

.selected-section h4 {
  margin: 0 0 12px;
}

.specs-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.spec-group label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 6px;
  color: #5f7488;
}

.spec-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.spec-btn {
  padding: 6px 14px;
  border-radius: 8px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: #fff;
  color: #17324b;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
}

.spec-btn.active {
  border-color: #2a6fd2;
  background: rgba(42, 111, 210, 0.08);
  color: #2a6fd2;
  font-weight: 600;
}

.price-diff {
  margin-top: 12px;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  text-align: center;
}

.price-diff.positive {
  background: rgba(255, 152, 0, 0.12);
  color: #f57c00;
}

.price-diff.negative {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.selector-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  padding: 16px 20px;
  border-top: 1px solid rgba(23, 50, 75, 0.08);
}

.cancel-btn {
  padding: 10px 20px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: #fff;
  color: #17324b;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.confirm-btn {
  padding: 10px 20px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.confirm-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
