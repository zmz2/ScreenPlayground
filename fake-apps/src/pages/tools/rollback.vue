<route lang="yaml">
meta:
  layout: tooling
</route>

<template>
  <div class="rollback-page">
    <header class="hero-shell">
      <div>
        <p class="eyebrow">Third-Party Rollback Workbench</p>
        <h1>树状回溯工作台</h1>
        <p class="hero-copy">
          每棵树只在根节点保存完整快照，后续节点统一使用 PR 卡片 + patch 链。这里用于验证回溯是否真的恢复了路由、摘要和界面联动，而不是只看日志。
        </p>
      </div>
      <div class="hero-actions">
        <v-chip color="cyan-lighten-3" variant="outlined">会话 {{ sessions.length }}</v-chip>
        <v-chip color="teal-lighten-3" variant="outlined">树 {{ trees.length }}</v-chip>
        <v-chip color="amber-lighten-3" variant="outlined">节点 {{ nodes.length }}</v-chip>
        <v-btn color="primary" prepend-icon="mdi-refresh" variant="flat" @click="refreshAll">刷新</v-btn>
      </div>
    </header>

    <section class="workspace-grid">
      <v-card class="panel-card side-panel" elevation="0" rounded="xl">
        <div class="panel-head">
          <div>
            <p class="panel-kicker">Sessions</p>
            <h2>活跃会话</h2>
          </div>
          <v-chip color="blue-grey" size="small">最近 60 秒</v-chip>
        </div>
        <div class="session-list">
          <button
            v-for="item in sessions"
            :key="item.sessionId"
            class="session-card"
            :class="{ 'is-active': item.sessionId === selectedSessionId }"
            type="button"
            @click="selectSession(item.sessionId)"
          >
            <div class="session-topline">
              <strong>{{ item.appId }}</strong>
              <span>{{ formatDate(item.lastSeen) }}</span>
            </div>
            <p>{{ item.currentRoute || '未知路由' }}</p>
            <div class="session-meta">
              <span>tree {{ item.currentTreeId ? 'ready' : 'empty' }}</span>
              <span :class="statusClass(item.verificationStatus)">{{ item.verificationStatus || 'idle' }}</span>
            </div>
          </button>
          <div v-if="sessions.length === 0" class="empty-state">暂无活跃 app 会话。先在另一个标签页打开任意 app，再回到这里刷新。</div>
        </div>
      </v-card>

      <v-card class="panel-card tree-panel" elevation="0" rounded="xl">
        <div class="panel-head">
          <div>
            <p class="panel-kicker">Tree</p>
            <h2>时间树</h2>
          </div>
          <v-select
            v-model="selectedTreeId"
            class="tree-select"
            density="compact"
            hide-details
            :items="treeOptions"
            label="选择树"
            variant="outlined"
            @update:model-value="refreshNodes"
          />
        </div>
        <div class="tree-scroll">
          <div v-for="item in treeNodes" :key="item.nodeId" class="tree-row" :style="{ '--depth': item.depth }">
            <button
              class="tree-node"
              :class="[
                item.type === 'root' ? 'is-root' : 'is-pr',
                item.nodeId === selectedNodeId ? 'is-selected' : '',
                verificationClass(item.verification?.status),
              ]"
              type="button"
              @click="selectNode(item.nodeId)"
            >
              <div class="tree-node-head">
                <span class="depth-tag">d{{ item.depth }}</span>
                <strong>{{ item.type === 'root' ? 'ROOT' : item.prCard?.title || item.eventName || item.nodeId }}</strong>
              </div>
              <p>{{ item.route }}</p>
              <div class="tree-node-meta">
                <span>{{ item.type === 'root' ? '完整快照' : `${item.patchSummary?.patchCount || 0} patch` }}</span>
                <span>{{ item.type === 'root' ? 'snapshot' : 'PR node' }}</span>
                <span :class="statusClass(item.verification?.status)">{{ item.verification?.status || 'unverified' }}</span>
              </div>
            </button>
          </div>
          <div v-if="treeNodes.length === 0" class="empty-state">当前会话下还没有树或节点。</div>
        </div>
      </v-card>

      <v-card class="panel-card detail-panel" elevation="0" rounded="xl">
        <div class="panel-head detail-head">
          <div>
            <p class="panel-kicker">Pull Request</p>
            <h2>{{ selectedNode?.type === 'root' ? '根快照' : selectedNode?.prCard?.title || '检查点详情' }}</h2>
          </div>
          <div class="detail-actions">
            <v-btn
              color="primary"
              :disabled="!selectedNode"
              prepend-icon="mdi-restore"
              variant="flat"
              @click="restoreSelected"
            >恢复到这里</v-btn>
            <v-btn :disabled="!selectedNode" prepend-icon="mdi-check-circle-outline" variant="outlined" @click="verifySelected">恢复后校验</v-btn>
            <v-btn :disabled="!selectedTreeId" prepend-icon="mdi-export" variant="text" @click="exportSelectedTree">导出树</v-btn>
          </div>
        </div>

        <div v-if="selectedNode" class="detail-scroll">
          <section class="detail-section badges-row">
            <v-chip color="cyan-darken-2" variant="flat">{{ selectedNode.type === 'root' ? 'Root Snapshot' : 'PR Node' }}</v-chip>
            <v-chip color="teal-darken-2" variant="flat">{{ selectedNode.route }}</v-chip>
            <v-chip :color="verificationChipColor(selectedNode.verification?.status)" variant="flat">{{ selectedNode.verification?.status || 'unverified' }}</v-chip>
          </section>

          <section v-if="selectedNode.type !== 'root'" class="detail-section">
            <h3>PR 卡片</h3>
            <div class="pr-card-grid">
              <article class="info-card">
                <h4>Why</h4>
                <p>{{ selectedNode.prCard?.why || '暂无说明' }}</p>
              </article>
              <article class="info-card">
                <h4>Risk</h4>
                <p>{{ selectedNode.prCard?.risk || '暂无风险说明' }}</p>
              </article>
              <article class="info-card full-span">
                <h4>Impact</h4>
                <ul>
                  <li v-for="item in selectedNode.prCard?.impact || []" :key="item">{{ item }}</li>
                </ul>
              </article>
              <article class="info-card full-span">
                <h4>Expected Effects</h4>
                <ul>
                  <li v-for="item in selectedNode.prCard?.expectedEffects || []" :key="item">{{ item }}</li>
                </ul>
              </article>
              <article class="info-card full-span">
                <h4>Review Checklist</h4>
                <ul>
                  <li v-for="item in selectedNode.prCard?.reviewChecklist || []" :key="item">{{ item }}</li>
                </ul>
              </article>
            </div>
          </section>

          <section class="detail-section">
            <div class="section-title-line">
              <h3>Patch 摘要</h3>
              <div class="inline-actions">
                <v-btn
                  :disabled="!parentNode"
                  prepend-icon="mdi-call-split"
                  size="small"
                  variant="text"
                  @click="compareWithParent"
                >比较父节点</v-btn>
                <v-btn
                  :disabled="!siblingNode"
                  prepend-icon="mdi-source-branch"
                  size="small"
                  variant="text"
                  @click="compareWithSibling"
                >比较兄弟节点</v-btn>
              </div>
            </div>
            <div class="summary-grid">
              <article class="metric-card">
                <span>patch</span>
                <strong>{{ selectedNode.patchSummary?.patchCount || 0 }}</strong>
              </article>
              <article class="metric-card">
                <span>store</span>
                <strong>{{ (selectedNode.patchSummary?.changedStores || []).length }}</strong>
              </article>
              <article class="metric-card">
                <span>storage</span>
                <strong>{{ (selectedNode.patchSummary?.changedStorageKeys || []).length }}</strong>
              </article>
            </div>
            <div class="code-block">{{ formatPatchSummary(selectedNode.patchSummary) }}</div>
          </section>

          <section class="detail-section">
            <h3>校验结果</h3>
            <div class="code-block">{{ formatVerification(selectedNode.verification) }}</div>
          </section>

          <section class="detail-section">
            <h3>证据摘要</h3>
            <div class="code-block">{{ formatEvidence(selectedNode.evidence) }}</div>
            <v-btn
              v-if="selectedNode.frameRef"
              prepend-icon="mdi-image-outline"
              variant="text"
              @click="window.open(selectedNode.frameRef, '_blank', 'noopener,noreferrer')"
            >
              打开截图
            </v-btn>
          </section>

          <section v-if="comparisonText" class="detail-section">
            <h3>比较结果</h3>
            <div class="code-block">{{ comparisonText }}</div>
          </section>
        </div>
        <div v-else class="empty-state detail-empty">先从中间树里选择一个节点。</div>
      </v-card>
    </section>
  </div>
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'

  const route = useRoute()
  const router = useRouter()
  const TOOL_SELECTION_STORAGE_KEY = 'rollback:tool-selection'

  const sessions = ref([])
  const trees = ref([])
  const nodes = ref([])
  const selectedSessionId = ref(String(route.query.sessionId || ''))
  const selectedTreeId = ref(String(route.query.treeId || ''))
  const selectedNodeId = ref(String(route.query.nodeId || ''))
  const comparisonText = ref('')
  let refreshTimer = 0

  function devtools () {
    return window.__APP_ROLLBACK_DEVTOOLS__ || null
  }

  function runtime () {
    return window.__APP_ROLLBACK_RUNTIME__ || null
  }

  function readStoredSelection () {
    if (typeof window === 'undefined' || !window.localStorage) return null
    try {
      return JSON.parse(window.localStorage.getItem(TOOL_SELECTION_STORAGE_KEY) || 'null')
    } catch {
      return null
    }
  }

  function persistSelection () {
    if (typeof window === 'undefined' || !window.localStorage) return
    const payload = {
      sessionId: selectedSessionId.value || '',
      treeId: selectedTreeId.value || '',
      nodeId: selectedNodeId.value || '',
      updatedAt: Date.now(),
    }
    window.localStorage.setItem(TOOL_SELECTION_STORAGE_KEY, JSON.stringify(payload))
  }

  function formatDate (ts = 0) {
    if (!ts) return '--'
    return new Date(ts).toLocaleString('zh-CN', { hour12: false })
  }

  function statusClass (status = '') {
    return `status-${String(status || 'idle').replace(/[^a-z0-9_-]/gi, '-')}`
  }

  function verificationClass (status = '') {
    if (status === 'failed') return 'verify-failed'
    if (status === 'passed' || status === 'verified') return 'verify-passed'
    return 'verify-pending'
  }

  function verificationChipColor (status = '') {
    if (status === 'failed') return 'error'
    if (status === 'passed' || status === 'verified' || status === 'root') return 'success'
    return 'grey-darken-1'
  }

  const treeOptions = computed(() => trees.value.map(item => ({
    title: `${item.appId} · ${formatDate(item.createdAt)}`,
    value: item.treeId,
  })).reverse())

  const selectedNode = computed(() => nodes.value.find(item => item.nodeId === selectedNodeId.value) || null)
  const parentNode = computed(() => nodes.value.find(item => item.nodeId === selectedNode.value?.parentId) || null)
  const siblingNode = computed(() => {
    const node = selectedNode.value
    if (!node?.parentId) return null
    return nodes.value.find(item => item.parentId === node.parentId && item.nodeId !== node.nodeId) || null
  })

  const treeNodes = computed(() => {
    const nodeById = new Map(nodes.value.map(item => [item.nodeId, item]))
    return nodes.value.map(item => {
      let depth = 0
      let cursor = item
      while (cursor?.parentId) {
        depth += 1
        cursor = nodeById.get(cursor.parentId)
      }
      return { ...item, depth }
    })
  })

  function syncQuery () {
    router.replace({
      query: {
        ...(selectedSessionId.value ? { sessionId: selectedSessionId.value } : {}),
        ...(selectedTreeId.value ? { treeId: selectedTreeId.value } : {}),
        ...(selectedNodeId.value ? { nodeId: selectedNodeId.value } : {}),
      },
    }).catch(() => {})
  }

  async function refreshSessions () {
    const api = devtools()
    if (!api?.listSessions) return
    sessions.value = await api.listSessions()
    if (!selectedSessionId.value && sessions.value.length > 0) {
      selectedSessionId.value = sessions.value[0].sessionId
    }
  }

  async function refreshTrees () {
    const api = devtools()
    if (!api?.listTrees || !selectedSessionId.value) {
      trees.value = []
      return
    }
    trees.value = await api.listTrees({ sessionId: selectedSessionId.value })
    if (!selectedTreeId.value && trees.value.length > 0) {
      selectedTreeId.value = trees.value.at(-1).treeId
    }
  }

  async function refreshNodes () {
    const api = devtools()
    if (!api?.listNodes || !selectedTreeId.value) {
      nodes.value = []
      return
    }
    nodes.value = await api.listNodes({ sessionId: selectedSessionId.value, treeId: selectedTreeId.value })
    if (!selectedNodeId.value && nodes.value.length > 0) {
      selectedNodeId.value = nodes.value.at(-1).nodeId
    }
  }

  async function refreshAll () {
    await refreshSessions()
    await refreshTrees()
    await refreshNodes()
    syncQuery()
  }

  async function selectSession (sessionId) {
    selectedSessionId.value = String(sessionId || '')
    selectedTreeId.value = ''
    selectedNodeId.value = ''
    comparisonText.value = ''
    await refreshTrees()
    await refreshNodes()
    syncQuery()
  }

  function selectNode (nodeId) {
    selectedNodeId.value = String(nodeId || '')
    comparisonText.value = ''
    syncQuery()
  }

  async function restoreSelected () {
    const api = devtools()
    if (!api?.restoreNode || !selectedNode.value) return
    const result = await api.restoreNode({
      sessionId: selectedSessionId.value,
      treeId: selectedTreeId.value,
      nodeId: selectedNodeId.value,
    })
    comparisonText.value = JSON.stringify(result, null, 2)
    await refreshNodes()
  }

  async function verifySelected () {
    const api = devtools()
    if (!api?.verifyNode || !selectedNode.value) return
    const result = await api.verifyNode({
      sessionId: selectedSessionId.value,
      treeId: selectedTreeId.value,
      nodeId: selectedNodeId.value,
    })
    comparisonText.value = JSON.stringify(result, null, 2)
    await refreshNodes()
  }

  async function exportSelectedTree () {
    const api = devtools()
    if (!api?.exportTree || !selectedTreeId.value) return
    const bundle = await api.exportTree({ sessionId: selectedSessionId.value, treeId: selectedTreeId.value })
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${selectedTreeId.value}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function compareWithParent () {
    const api = runtime()
    if (!api?.compareNodes || !selectedNode.value || !parentNode.value) return
    const result = await api.compareNodes({
      treeId: selectedTreeId.value,
      leftNodeId: parentNode.value.nodeId,
      rightNodeId: selectedNode.value.nodeId,
    })
    comparisonText.value = JSON.stringify(result, null, 2)
  }

  async function compareWithSibling () {
    const api = runtime()
    if (!api?.compareNodes || !selectedNode.value || !siblingNode.value) return
    const result = await api.compareNodes({
      treeId: selectedTreeId.value,
      leftNodeId: siblingNode.value.nodeId,
      rightNodeId: selectedNode.value.nodeId,
    })
    comparisonText.value = JSON.stringify(result, null, 2)
  }

  function formatPatchSummary (summary = {}) {
    return JSON.stringify(summary || {}, null, 2)
  }

  function formatVerification (verification = {}) {
    return JSON.stringify(verification || {}, null, 2)
  }

  function formatEvidence (evidence = {}) {
    return JSON.stringify(evidence || {}, null, 2)
  }

  watch(selectedTreeId, async value => {
    if (!value) return
    selectedNodeId.value = ''
    await refreshNodes()
    syncQuery()
  })

  watch([selectedSessionId, selectedTreeId, selectedNodeId], () => {
    persistSelection()
  })

  onMounted(async () => {
    if (!selectedSessionId.value && !selectedTreeId.value && !selectedNodeId.value) {
      const stored = readStoredSelection()
      if (stored) {
        selectedSessionId.value = String(stored.sessionId || '')
        selectedTreeId.value = String(stored.treeId || '')
        selectedNodeId.value = String(stored.nodeId || '')
      }
    }
    await refreshAll()
    refreshTimer = window.setInterval(() => {
      void refreshAll()
    }, 2500)
  })

  onBeforeUnmount(() => {
    if (refreshTimer) {
      window.clearInterval(refreshTimer)
      refreshTimer = 0
    }
  })
</script>

<style scoped>
.rollback-page {
  min-height: 100vh;
  padding: 1.5rem;
  color: #e5eef8;
}

.hero-shell {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.25rem 1.4rem;
  border: 1px solid rgba(149, 173, 210, 0.18);
  border-radius: 28px;
  background: rgba(11, 18, 29, 0.72);
  backdrop-filter: blur(18px);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
}

.eyebrow,
.panel-kicker {
  margin: 0 0 0.35rem;
  font-size: 0.76rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #7bc0dd;
}

.hero-shell h1,
.panel-head h2 {
  margin: 0;
}

.hero-copy {
  max-width: 62rem;
  margin: 0.75rem 0 0;
  color: rgba(229, 238, 248, 0.78);
  line-height: 1.7;
}

.hero-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.workspace-grid {
  display: grid;
  grid-template-columns: 320px minmax(420px, 1.1fr) minmax(420px, 1fr);
  gap: 1rem;
  margin-top: 1rem;
}

.panel-card {
  min-height: 72vh;
  padding: 1rem;
  background: rgba(8, 13, 22, 0.84);
  border: 1px solid rgba(149, 173, 210, 0.14);
  color: #e5eef8;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.8rem;
  margin-bottom: 1rem;
}

.tree-select {
  max-width: 16rem;
}

.session-list,
.tree-scroll,
.detail-scroll {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  max-height: calc(72vh - 4rem);
  overflow: auto;
}

.session-card,
.tree-node {
  width: 100%;
  padding: 0.9rem 1rem;
  border-radius: 18px;
  border: 1px solid rgba(124, 154, 195, 0.16);
  background: rgba(17, 24, 38, 0.9);
  color: inherit;
  text-align: left;
  transition: transform 120ms ease, border-color 120ms ease, background 120ms ease;
}

.session-card:hover,
.tree-node:hover,
.session-card.is-active,
.tree-node.is-selected {
  transform: translateY(-1px);
  border-color: rgba(111, 226, 199, 0.72);
  background: rgba(19, 31, 48, 0.96);
}

.session-topline,
.tree-node-head,
.tree-node-meta,
.session-meta,
.section-title-line,
.inline-actions,
.detail-actions,
.badges-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.session-card p,
.tree-node p {
  margin: 0.5rem 0;
  color: rgba(229, 238, 248, 0.7);
}

.tree-row {
  padding-left: calc(var(--depth) * 1.1rem);
}

.tree-node.is-root {
  border-color: rgba(115, 194, 255, 0.34);
}

.tree-node.verify-passed {
  box-shadow: inset 0 0 0 1px rgba(111, 226, 199, 0.52);
}

.tree-node.verify-failed {
  box-shadow: inset 0 0 0 1px rgba(245, 120, 120, 0.58);
}

.depth-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2rem;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  background: rgba(62, 84, 117, 0.58);
  font-size: 0.78rem;
}

.detail-head {
  align-items: flex-start;
}

.detail-actions {
  justify-content: flex-end;
}

.detail-section {
  padding: 1rem;
  border-radius: 20px;
  background: rgba(18, 28, 44, 0.9);
  border: 1px solid rgba(142, 166, 198, 0.14);
}

.detail-section h3,
.info-card h4 {
  margin-top: 0;
}

.pr-card-grid,
.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}

.info-card,
.metric-card {
  padding: 0.9rem 1rem;
  border-radius: 18px;
  background: rgba(9, 15, 26, 0.65);
  border: 1px solid rgba(142, 166, 198, 0.12);
}

.full-span {
  grid-column: 1 / -1;
}

.metric-card span {
  color: rgba(229, 238, 248, 0.62);
}

.metric-card strong {
  display: block;
  margin-top: 0.3rem;
  font-size: 1.45rem;
}

.code-block {
  margin-top: 0.8rem;
  padding: 0.95rem;
  border-radius: 16px;
  background: #050a12;
  border: 1px solid rgba(125, 152, 190, 0.16);
  color: #9fd6ff;
  font-size: 0.84rem;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

.empty-state {
  padding: 1rem;
  border-radius: 18px;
  border: 1px dashed rgba(135, 158, 189, 0.24);
  color: rgba(229, 238, 248, 0.7);
}

.detail-empty {
  margin-top: 1rem;
}

.status-passed,
.status-verified,
.status-root {
  color: #6fe2c7;
}

.status-failed {
  color: #ff8f8f;
}

.status-unverified,
.status-idle {
  color: #f5cb74;
}

@media (max-width: 1400px) {
  .workspace-grid {
    grid-template-columns: 1fr;
  }

  .panel-card {
    min-height: auto;
  }

  .session-list,
  .tree-scroll,
  .detail-scroll {
    max-height: none;
  }
}
</style>
