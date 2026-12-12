<template>
  <div class="custom-select-dropdown" :style="{ minWidth: minWidth }">
    <button
      ref="triggerRef"
      class="select-trigger"
      type="button"
      @click="toggleOpen"
    >
      <span class="select-label">{{ label }}</span>
      <span class="select-value">{{ displayValue }}</span>
      <v-icon
        class="select-arrow"
        :class="{ 'select-arrow--open': isOpen }"
        icon="mdi-chevron-down"
        size="18"
      />
    </button>

    <transition name="dropdown-fade">
      <div
        v-if="isOpen"
        ref="menuRef"
        class="select-menu"
        :style="menuStyle"
      >
        <div
          v-for="item in items"
          :key="getItemValue(item)"
          class="select-option"
          :class="{ 'select-option--selected': isSelected(item) }"
          @click="selectItem(item)"
        >
          <span class="option-text">{{ getItemLabel(item) }}</span>
          <v-icon
            v-if="isSelected(item)"
            class="option-check"
            icon="mdi-check"
            size="16"
          />
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
  import { computed, onMounted, onUnmounted, ref } from 'vue'

  const props = defineProps({
    modelValue: {
      type: [String, Number],
      default: null,
    },
    items: {
      type: Array,
      default: () => [],
    },
    label: {
      type: String,
      default: '',
    },
    itemLabel: {
      type: String,
      default: 'label',
    },
    itemValue: {
      type: String,
      default: 'value',
    },
    minWidth: {
      type: String,
      default: '140px',
    },
  })

  const emit = defineEmits(['update:modelValue'])

  const isOpen = ref(false)
  const triggerRef = ref(null)
  const menuRef = ref(null)

  const displayValue = computed(() => {
    if (props.modelValue === null || props.modelValue === undefined) {
      return 'All'
    }
    const found = props.items.find(item => getItemValue(item) === props.modelValue)
    return found ? getItemLabel(found) : String(props.modelValue)
  })

  function getItemLabel (item) {
    if (typeof item === 'string' || typeof item === 'number') {
      return String(item)
    }
    return String(item[props.itemLabel] ?? item)
  }

  function getItemValue (item) {
    if (typeof item === 'string' || typeof item === 'number') {
      return item
    }
    return item[props.itemValue] ?? item
  }

  function isSelected (item) {
    return getItemValue(item) === props.modelValue
  }

  function selectItem (item) {
    emit('update:modelValue', getItemValue(item))
    isOpen.value = false
  }

  function toggleOpen () {
    isOpen.value = !isOpen.value
  }

  const menuStyle = computed(() => {
    if (!triggerRef.value) return {}
    const rect = triggerRef.value.getBoundingClientRect()
    return {
      position: 'absolute',
      top: `${rect.bottom + 8}px`,
      left: '0px',
      minWidth: `${Math.max(rect.width, 160)}px`,
    }
  })

  function handleClickOutside (event) {
    if (
      isOpen.value
      && triggerRef.value
      && menuRef.value
      && !triggerRef.value.contains(event.target)
      && !menuRef.value.contains(event.target)
    ) {
      isOpen.value = false
    }
  }

  onMounted(() => {
    document.addEventListener('click', handleClickOutside)
  })

  onUnmounted(() => {
    document.removeEventListener('click', handleClickOutside)
  })
</script>

<style scoped>
  .custom-select-dropdown {
    position: relative;
    display: inline-block;
    z-index: 100;
  }

  .select-trigger {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border: 1px solid rgba(45, 107, 114, 0.15);
    border-radius: 999px;
    background: linear-gradient(145deg, #ffffff 0%, #f0f5f7 100%);
    cursor: pointer;
    font-size: 0.9rem;
    color: #3d5054;
    transition: all 200ms cubic-bezier(0.4, 0, 0.2, 1);
    white-space: nowrap;
    box-shadow: 0 2px 8px rgba(45, 107, 114, 0.06);
  }

  .select-trigger:hover {
    border-color: rgba(45, 107, 114, 0.3);
    background: linear-gradient(145deg, #f7faf9 0%, #ffffff 100%);
    box-shadow: 0 4px 16px rgba(45, 107, 114, 0.1);
  }

  .select-trigger:focus-visible {
    outline: none;
    border-color: #2d6b72;
    box-shadow: 0 0 0 3px rgba(45, 107, 114, 0.15);
  }

  .select-trigger:active {
    transform: scale(0.98);
  }

  .select-label {
    color: #5a6d70;
    font-weight: 500;
  }

  .select-value {
    font-weight: 700;
    color: #1a3d42;
  }

  .select-arrow {
    transition: transform 200ms ease;
    color: #5a6d70;
  }

  .select-arrow--open {
    transform: rotate(180deg);
  }

  .select-menu {
    z-index: 1001;
    background: #ffffff;
    border: 1px solid rgba(45, 107, 114, 0.12);
    border-radius: 18px;
    box-shadow: 0 8px 32px rgba(45, 107, 114, 0.12), 0 2px 8px rgba(45, 107, 114, 0.06);
    padding: 8px;
    overflow: hidden;
  }

  .select-option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-radius: 14px;
    cursor: pointer;
    font-size: 0.95rem;
    color: #3d5054;
    transition: all 150ms ease;
  }

  .select-option:hover {
    background: linear-gradient(145deg, rgba(45, 107, 114, 0.08) 0%, rgba(45, 107, 114, 0.04) 100%);
    color: #2d6b72;
  }

  .select-option--selected {
    background: linear-gradient(145deg, rgba(45, 107, 114, 0.12) 0%, rgba(45, 107, 114, 0.06) 100%);
    color: #2d6b72;
    font-weight: 700;
  }

  .option-text {
    flex: 1;
  }

  .option-check {
    color: #2d6b72;
  }

  .dropdown-fade-enter-active,
  .dropdown-fade-leave-active {
    transition: opacity 180ms ease, transform 180ms ease;
  }

  .dropdown-fade-enter-from,
  .dropdown-fade-leave-to {
    opacity: 0;
    transform: translateY(-8px) scale(0.98);
  }

  .dropdown-fade-enter-to,
  .dropdown-fade-leave-from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
</style>
