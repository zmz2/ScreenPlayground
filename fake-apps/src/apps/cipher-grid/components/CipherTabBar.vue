<template>
  <nav class="cipher-tabbar" data-testid="cipher-tabbar">
    <button
      class="tab-item"
      :class="{ active: activeTab === 'home' }"
      data-testid="cipher-tab-home"
      type="button"
      @click="navigate('home')"
    >
      <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
      <span>Home</span>
    </button>
    <button
      class="tab-item"
      :class="{ active: activeTab === 'entries' }"
      data-testid="cipher-tab-entries"
      type="button"
      @click="navigate('entries')"
    >
      <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path d="M20 7h-9m9 10h-9m0-5h9M4 7h.01M4 12h.01M4 17h.01M9 7h.01M9 12h.01M9 17h.01M14 7h.01M14 12h.01M14 17h.01" />
      </svg>
      <span>Passwords</span>
    </button>
    <button
      class="tab-item"
      :class="{ active: activeTab === 'generator' }"
      data-testid="cipher-tab-generator"
      type="button"
      @click="navigate('generator')"
    >
      <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path d="M15 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm-3 11.5V14l-3-3 3-3v2.5m0-2.5L7 10m5 8l3 3 3-3m-3-3v4" />
      </svg>
      <span>Generator</span>
    </button>
    <button
      class="tab-item"
      :class="{ active: activeTab === 'safety' }"
      data-testid="cipher-tab-safety"
      type="button"
      @click="navigate('safety')"
    >
      <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
      <span>Security</span>
    </button>
  </nav>
</template>

<script setup>
  const props = defineProps({
    activeTab: {
      type: String,
      default: 'home',
    },
  })

  const router = useRouter()

  function navigate (tab) {
    switch (tab) {
      case 'home': {
        router.push('/apps/cipher-grid')
        break
      }
      case 'entries': {
        router.push('/apps/cipher-grid/entries')
        break
      }
      case 'generator': {
        router.push('/apps/cipher-grid/generator')
        break
      }
      case 'safety': {
        router.push('/apps/cipher-grid/safety')
        break
      }
    }
  }
</script>

<style scoped>
.cipher-tabbar {
  --accent-gold: #c9973a;
  --accent-gold-light: #e8b95c;
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 100;
  display: flex;
  background: rgba(5, 10, 16, 0.94);
  backdrop-filter: blur(28px);
  -webkit-backdrop-filter: blur(28px);
  border-top: 1px solid rgba(201, 151, 58, 0.12);
  padding: 0 0 env(safe-area-inset-bottom, 0);
  box-shadow: 0 -8px 40px rgba(0, 0, 0, 0.55), 0 -1px 0 rgba(201, 151, 58, 0.06) inset;
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 10px 4px 16px;
  border: none;
  background: transparent;
  color: #7a90a8;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  position: relative;
  transition: color 0.25s ease, background 0.25s ease;
  font-family: inherit;
}

.tab-item svg {
  width: 24px;
  height: 24px;
  transition: transform 0.25s ease;
}

.tab-item span {
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.04em;
}

.tab-item:hover {
  color: var(--accent-gold-light);
  background: rgba(201, 151, 58, 0.04);
}

.tab-item:hover svg {
  transform: translateY(-2px);
}

.tab-item.active {
  color: var(--accent-gold-light);
}

.tab-item.active::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 32px;
  height: 3px;
  border-radius: 0 0 12px 12px;
  background: linear-gradient(90deg, #a07830, var(--accent-gold), var(--accent-gold-light), var(--accent-gold), #a07830);
  background-size: 200% 100%;
  box-shadow: 0 0 14px rgba(201, 151, 58, 0.5), 0 2px 8px rgba(160, 120, 48, 0.3);
  animation: tab-shimmer 2.5s ease-in-out infinite;
}

.tab-item.active span {
  font-weight: 700;
}

.tab-item:focus-visible {
  outline: none;
  background: rgba(201, 151, 58, 0.08);
  border-radius: 8px;
}

@keyframes tab-shimmer {
  0% { background-position: 0% 0%; }
  100% { background-position: 200% 0%; }
}
</style>
