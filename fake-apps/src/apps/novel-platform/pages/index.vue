<template>
  <div class="novel-platform" :class="{ 'night-mode': store.readerState.nightMode && activeTab !== 'reader' }" data-testid="novel-platform-shell">
    <header class="app-header">
      <h1 class="app-title">Novel World</h1>
    </header>

    <main class="app-content">
      <div v-if="activeTab === 'bookstore'" class="tab-content">
        <BookstorePage />
      </div>
      <div v-else-if="activeTab === 'creation'" class="tab-content">
        <CreationPage />
      </div>
      <div v-else-if="activeTab === 'bookshelf'" class="tab-content">
        <BookshelfPage />
      </div>
    </main>

    <nav class="bottom-nav">
      <button
        class="nav-item"
        data-testid="tab-bookstore"
        :class="{ active: activeTab === 'bookstore' }"
        @click="store.navigateToBookCity()"
      >
        <span class="nav-icon">📚</span>
        <span class="nav-label">Browse</span>
      </button>
      <button
        class="nav-item"
        data-testid="tab-creation"
        :class="{ active: activeTab === 'creation' }"
        @click="store.navigateToWritingModule()"
      >
        <span class="nav-icon">✍️</span>
        <span class="nav-label">Write</span>
      </button>
      <button
        class="nav-item"
        data-testid="tab-bookshelf"
        :class="{ active: activeTab === 'bookshelf' }"
        @click="store.navigateToBookshelf()"
      >
        <span class="nav-icon">📖</span>
        <span class="nav-label">Library</span>
      </button>
    </nav>

    <Teleport to="body">
      <ReaderPage v-if="activeTab === 'reader'" />
    </Teleport>

    <Teleport to="body">
      <WorkEditorPage v-if="activeTab === 'editor'" />
    </Teleport>
  </div>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import BookshelfPage from '@/apps/novel-platform/pages/bookshelf.vue'
  import BookstorePage from '@/apps/novel-platform/pages/bookstore.vue'
  import CreationPage from '@/apps/novel-platform/pages/creation.vue'
  import ReaderPage from '@/apps/novel-platform/pages/reader.vue'
  import WorkEditorPage from '@/apps/novel-platform/pages/work-editor.vue'
  import { useNovelPlatformStore } from '@/apps/novel-platform/stores/novel'

  const store = useNovelPlatformStore()

  const activeTab = computed(() => store.activeTab)

  onMounted(() => {
    if (!store.libraryReady) {
      store.initLibrary()
    }
  })
</script>

<style scoped>
.novel-platform {
  min-height: 100vh;
  background: #f5f5f7;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 16px 20px;
  text-align: center;
  flex-shrink: 0;
}

.app-title {
  margin: 0;
  font-size: 1.4rem;
  color: white;
  font-weight: 700;
  letter-spacing: 2px;
}

.app-content {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 60px;
}

.tab-content {
  min-height: calc(100vh - 120px);
}

.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  background: white;
  border-top: 1px solid #e8e8e8;
  z-index: 100;
  height: 60px;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.05);
}

.nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: none;
  background: transparent;
  cursor: pointer;
  padding: 8px;
  color: #888;
  transition: color 0.2s;
}

.nav-item.active {
  color: #667eea;
}

.nav-icon {
  font-size: 1.4rem;
}

.nav-label {
  font-size: 0.75rem;
  font-weight: 500;
}

.night-mode {
  background: #1a1a2e;
  color: #e0e0e0;
}

.night-mode .bottom-nav {
  background: #16213e;
  border-top-color: #2a2a4a;
}

.night-mode .nav-item {
  color: #888;
}

.night-mode .nav-item.active {
  color: #667eea;
}
</style>
