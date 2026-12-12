<template>
  <section class="shared-vaults-page">
    <header class="page-header">
      <button class="back-btn" type="button" @click="router.back()">
        <svg
          fill="none"
          height="20"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="20"
        ><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
      </button>
      <h1>Password Sharing</h1>
    </header>

    <section class="share-intro">
      <p>Securely share passwords with trusted people, with access permissions and expiration settings</p>
    </section>

    <section class="shared-list">
      <article v-for="s in sharedItems" :key="s.id" class="shared-card">
        <div class="shared-info">
          <strong>{{ s.title }}</strong>
          <div class="shared-meta">
            <span>👤 {{ s.sharedWith }}</span>
            <span>📅 Expires: {{ s.expires }}</span>
          </div>
        </div>
        <span class="perm-badge" :class="s.permission">{{ s.permissionLabel }}</span>
        <button v-if="!s.revoked" class="revoke-btn" type="button" @click="revoke(s.id)">Revoke</button>
        <span v-else class="revoked-label">Revoked</span>
      </article>
    </section>

    <section class="share-form-card">
      <h3>New Share</h3>
      <div class="form-group">
        <label>Select Account</label>
        <select v-model="shareDraft.account">
          <option value="">Please select</option>
          <option v-for="a in availableAccounts" :key="a.id" :value="a.id">{{ a.title }}</option>
        </select>
      </div>
      <div class="form-group">
        <label>Share with</label>
        <input v-model="shareDraft.email" placeholder="Recipient email" type="email">
      </div>
      <div class="form-group">
        <label>Permission</label>
        <select v-model="shareDraft.permission">
          <option value="read">View Only</option>
          <option value="copy">View + Copy</option>
        </select>
      </div>
      <button class="share-btn" type="button" @click="createShare">Create Share</button>
    </section>
  </section>
</template>

<script setup>
  const router = useRouter()

  const sharedItems = ref([
    { id: 1, title: 'Home Wi-Fi', sharedWith: 'Family', expires: '2026-06-01', permission: 'read', permissionLabel: 'View Only', revoked: false },
    { id: 2, title: 'Netflix', sharedWith: 'Roommate', expires: '2026-04-15', permission: 'copy', permissionLabel: 'View + Copy', revoked: false },
    { id: 3, title: 'Company VPN', sharedWith: 'Colleague', expires: '2026-03-01', permission: 'read', permissionLabel: 'View Only', revoked: true },
  ])

  const availableAccounts = [
    { id: 1, title: 'Apple Account' },
    { id: 2, title: 'Home Wi-Fi' },
    { id: 3, title: 'Netflix' },
  ]

  const shareDraft = reactive({ account: '', email: '', permission: 'read' })

  function revoke (id) {
    const item = sharedItems.value.find(s => s.id === id)
    if (item) item.revoked = true
  }

  function createShare () {
    if (!shareDraft.account || !shareDraft.email) return
    const account = availableAccounts.find(a => a.id === shareDraft.account)
    sharedItems.value.unshift({
      id: Date.now(),
      title: account?.title || '',
      sharedWith: shareDraft.email,
      expires: 'Never',
      permission: shareDraft.permission,
      permissionLabel: shareDraft.permission === 'read' ? 'View Only' : 'View + Copy',
      revoked: false,
    })
    shareDraft.account = ''
    shareDraft.email = ''
  }
</script>

<style scoped>
.shared-vaults-page { min-height: calc(100vh - 24px); padding: 18px; padding-bottom: 80px; background: linear-gradient(180deg, #070d1a, #0c1526 48%, #e2e8ee 48%, #edf1f5 100%); color: #e4ecf7; }
.page-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.back-btn { background: none; border: none; cursor: pointer; color: #c9973a; }
.page-header h1 { margin: 0; font-size: 20px; }

.share-intro { background: rgba(201,151,58,0.08); border: 1px solid rgba(201,151,58,0.15); border-radius: 12px; padding: 14px; margin-bottom: 16px; font-size: 13px; color: #7a90a8; }

.shared-list { display: grid; gap: 10px; margin-bottom: 20px; }
.shared-card { background: rgba(10,18,32,0.9); border-radius: 14px; padding: 14px; border: 1px solid rgba(201,151,58,0.12); }
.shared-info strong { font-size: 15px; }
.shared-meta { display: flex; gap: 12px; margin-top: 4px; font-size: 12px; color: #7a90a8; }
.perm-badge { display: inline-block; padding: 3px 8px; border-radius: 6px; font-size: 11px; margin-top: 8px; }
.perm-badge.read { background: rgba(201,151,58,0.1); color: #e8b95c; }
.perm-badge.copy { background: rgba(26,171,110,0.1); color: #3dd49e; }
.revoke-btn { background: rgba(212,80,80,0.1); border: 1px solid rgba(212,80,80,0.2); color: #ffb3b3; border-radius: 8px; padding: 6px 12px; cursor: pointer; font-size: 12px; margin-top: 8px; }
.revoked-label { font-size: 12px; color: #7a90a8; margin-top: 8px; }

.share-form-card { background: rgba(10,18,32,0.9); border-radius: 14px; padding: 16px; border: 1px solid rgba(201,151,58,0.15); }
.share-form-card h3 { margin: 0 0 14px; }
.form-group { margin-bottom: 12px; }
.form-group label { display: block; font-size: 12px; color: #7a90a8; margin-bottom: 6px; }
.form-group select, .form-group input { width: 100%; border: 1.5px solid rgba(201,151,58,0.2); border-radius: 10px; padding: 12px; background: rgba(7,13,26,0.8); color: #e4ecf7; font-size: 14px; }
.share-btn { width: 100%; background: linear-gradient(135deg, #c9973a, #a07830); color: #fff; border: none; border-radius: 10px; padding: 12px; cursor: pointer; font-weight: 600; font-size: 14px; margin-top: 8px; }
</style>
