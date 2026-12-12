<template>
  <v-dialog v-model="dialogModel" max-width="420">
    <v-card>
      <v-card-title class="text-subtitle-1">{{ product?.name }}</v-card-title>
      <v-divider />
      <v-card-text>
        <div class="text-body-2 text-medium-emphasis mb-3">{{ product?.subtitle }}</div>
        <div class="mb-4">
          <div class="text-subtitle-2 font-weight-medium mb-2">Spec</div>
          <v-chip-group v-model="skuId" color="primary" column>
            <v-chip v-for="sku in product?.skus || []" :key="sku.id" :value="sku.id" variant="outlined">
              {{ sku.spec }} ¥{{ sku.price }}
            </v-chip>
          </v-chip-group>
        </div>
        <div v-for="option in product?.options || []" :key="option.id" class="mb-4">
          <div class="text-subtitle-2 font-weight-medium mb-2">
            {{ option.name }}
            <span v-if="option.required" class="text-error">*</span>
          </div>
          <template v-if="option.type === 'single'">
            <v-chip-group v-model="singleSelections[option.id]" color="primary" column>
              <v-chip
                v-for="value in option.values"
                :key="typeof value === 'string' ? value : value.name"
                :value="value"
                variant="outlined"
              >
                {{ typeof value === 'string' ? value : `${value.name}${value.price ? ` +¥${value.price}` : ''}` }}
              </v-chip>
            </v-chip-group>
          </template>
          <template v-else>
            <v-chip-group v-model="multiSelections[option.id]" color="primary" column multiple>
              <v-chip
                v-for="value in option.values"
                :key="typeof value === 'string' ? value : value.name"
                :value="value"
                variant="outlined"
              >
                {{ typeof value === 'string' ? value : `${value.name}${value.price ? ` +¥${value.price}` : ''}` }}
              </v-chip>
            </v-chip-group>
          </template>
        </div>
        <div class="text-h6 text-primary">Total ¥{{ totalPrice.toFixed(2) }}</div>
      </v-card-text>
      <v-divider />
      <v-card-actions>
        <v-btn variant="text" @click="close">Cancel</v-btn>
        <v-btn color="primary" @click="confirm">Add to Cart</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
  import { computed, reactive, ref, watch } from 'vue'
  import { useCartStore } from '@/apps/takeout/stores/cart'

  const props = defineProps({
    modelValue: {
      type: Boolean,
      default: false,
    },
    product: {
      type: Object,
      default: null,
    },
    merchantId: {
      type: String,
      default: '',
    },
  })

  const emit = defineEmits(['update:modelValue'])

  const cart = useCartStore()

  const skuId = ref('')
  const singleSelections = reactive({})
  const multiSelections = reactive({})

  const dialogModel = computed({
    get: () => props.modelValue,
    set: value => emit('update:modelValue', value),
  })

  watch(
    () => props.product,
    product => {
      if (!product) return
      skuId.value = product.skus[0]?.id ?? ''
      for (const key of Object.keys(singleSelections)) delete singleSelections[key]
      for (const key of Object.keys(multiSelections)) delete multiSelections[key]
      for (const option of product.options || []) {
        if (option.type === 'single') {
          singleSelections[option.id] = option.required ? option.values[0] : null
        } else {
          multiSelections[option.id] = []
        }
      }
    },
    { immediate: true },
  )

  const selectedSku = computed(() => props.product?.skus.find(sku => sku.id === skuId.value) ?? null)

  const totalPrice = computed(() => {
    const skuPrice = selectedSku.value?.price ?? 0
    const optionPrices = [
      ...Object.entries(singleSelections).map(([id, value]) => {
        if (!value) return 0
        return typeof value === 'object' ? value.price ?? 0 : 0
      }),
      ...Object.entries(multiSelections).flatMap(([id, values]) =>
        (values || []).map(value => (typeof value === 'object' ? value.price ?? 0 : 0)),
      ),
    ].reduce((acc, cur) => acc + cur, 0)
    return skuPrice + optionPrices
  })

  function close () {
    emit('update:modelValue', false)
  }

  function confirm () {
    if (!props.product || !selectedSku.value) return
    for (const option of props.product.options || []) {
      if (option.required) {
        if (option.type === 'single' && !singleSelections[option.id]) {
          return
        }
        if (option.type === 'multi' && !(multiSelections[option.id]?.length)) {
          return
        }
      }
    }
    const selectedOptions = [
      ...Object.entries(singleSelections)
        .map(([optionId, value]) => ({
          option: props.product.options.find(opt => opt.id === optionId),
          value,
        }))
        .filter(item => item.value),
      ...Object.entries(multiSelections).flatMap(([optionId, values]) =>
        values.map(value => ({
          option: props.product.options.find(opt => opt.id === optionId),
          value,
        })),
      ),
    ]
    const line = cart.buildLineItem(
      { ...props.product, merchantId: props.merchantId },
      selectedSku.value,
      selectedOptions,
    )
    cart.addItem({
      product: { ...props.product, merchantId: props.merchantId },
      sku: selectedSku.value,
      options: line.options,
      price: line.price,
    })
    close()
  }
</script>
