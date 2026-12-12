<template>
  <div id="wealth-page" class="wealth-page">
    <div id="wealth-title" class="page-title">Funds Wealth</div>
    <div class="tabs-bar">
      <v-btn-toggle
        v-model="activeTab"
        density="compact"
        divided
        mandatory
        rounded="lg"
        variant="outlined"
      >
        <v-btn id="tab-funds" value="funds">Funds</v-btn>
        <v-btn id="tab-products" value="products">Wealth</v-btn>
        <v-btn id="tab-holdings" value="holdings">Holdings</v-btn>
      </v-btn-toggle>
    </div>

    <template v-if="activeTab === 'funds'">
      <div id="fund-list" class="fund-list">
        <v-card v-for="f in store.fundList" :key="f.id" class="fund-card" variant="outlined">
          <v-card-text>
            <div class="fund-header">
              <div><span class="fund-name">{{ f.name }}</span><v-chip class="ml-2" size="x-small">{{ f.type }}</v-chip></div>
              <span class="fund-nv">NAV {{ f.netValue }}</span>
            </div>
            <v-text-field
              v-model="fundAmounts[f.id]"
              class="mt-2"
              density="compact"
              hide-details
              label="Subscribe Amount"
              prefix="￥"
              type="number"
              variant="outlined"
            />
            <v-btn
              block
              class="mt-2"
              color="primary"
              :disabled="!fundAmounts[f.id] || fundAmounts[f.id] < 10 || fundAmounts[f.id] > store.deposit.balance"
              size="small"
              variant="tonal"
              @click="handleBuyFund(f.id)"
            >Subscribe</v-btn>
          </v-card-text>
        </v-card>
      </div>
    </template>

    <template v-if="activeTab === 'products'">
      <v-select
        v-model="riskFilter"
        class="risk-filter"
        data-testid="bank-wealth-risk-filter"
        density="compact"
        hide-details
        :items="['all', 'Low', 'Medium', 'Low/Medium', 'High']"
        label="Risk Level"
        variant="outlined"
        @update:model-value="applyRiskFilter"
      />
      <div id="product-list" class="product-list">
        <v-card v-for="p in filteredProducts" :key="p.id" class="product-card" :data-testid="`bank-wealth-product-${p.id}`" variant="outlined">
          <v-card-text>
            <div class="product-header">
              <span class="product-name">{{ p.name }}</span>
              <div class="product-tags">
                <v-chip color="secondary" size="small">{{ p.riskLevel }} Risk</v-chip>
                <v-chip color="info" size="small">¥{{ p.price.toLocaleString() }}</v-chip>
              </div>
            </div>
            <div class="product-stats">
              <div><div class="label">Expected Annual Return</div><div class="value yield">{{ p.rate }}</div></div>
              <div><div class="label">Investment Term</div><div class="value">{{ p.term }}</div></div>
              <div><div class="label">Min. Invest Amount</div><div class="value">￥{{ p.price.toLocaleString() }}</div></div>
            </div>
            <v-btn
              block
              class="mt-2"
              color="primary"
              :disabled="store.deposit.balance < p.price"
              variant="tonal"
              @click="handleBuyProduct(p)"
            >Buy</v-btn>
          </v-card-text>
        </v-card>
      </div>
    </template>

    <template v-if="activeTab === 'holdings'">
      <div id="holdings-list" class="held-list">
        <v-card v-for="h in store.holdings" :key="h.fundId" class="held-card" variant="outlined">
          <v-card-text>
            <div class="held-header">
              <span class="product-name">{{ h.fundName }}</span>
              <v-chip color="success" size="small">{{ h.fundType || 'Wealth' }}</v-chip>
            </div>
            <div class="held-stats">
              <div><div class="label">Shares</div><div class="value">{{ h.shares.toFixed(2) }}</div></div>
              <div><div class="label">Purchase NAV</div><div class="value">{{ h.buyNetValue }}</div></div>
              <div v-if="store.fundList.find(f=>f.id===h.fundId)"><div class="label">Current NAV</div><div class="value">{{ store.fundList.find(f=>f.id===h.fundId).netValue }}</div></div>
              <div><div class="label">Market Value</div><div class="value yield">{{ formatMoney(h.fundId.startsWith('wp') ? h.shares : h.shares * (store.fundList.find(f=>f.id===h.fundId)?.netValue || h.buyNetValue)) }}</div></div>
            </div>
            <v-btn
              block
              class="mt-2"
              color="error"
              variant="tonal"
              @click="handleRedeem(h.fundId)"
            >Redeem</v-btn>
          </v-card-text>
        </v-card>
        <div v-if="store.holdings.length === 0" class="empty-held">
          <v-icon color="grey" icon="mdi-trending-neutral" size="large" /><div class="empty-text">No holdings yet</div>
        </div>
      </div>
    </template>

    <v-snackbar v-model="store.toast.show" :color="store.toast.type === 'error' ? 'error' : 'success'" timeout="2500" top>{{ store.toast.message }}</v-snackbar>
    <div id="wealth-bottom-nav"><BottomNav /></div>
  </div>
</template>
<script setup>
  import { computed, onMounted, ref } from 'vue'
  import BottomNav from '@/apps/online-banking/components/BottomNav.vue'
  import { useBankingStore } from '@/apps/online-banking/stores/banking'
  const store = useBankingStore()
  const activeTab = ref('funds')
  const riskFilter = ref(store.wealthRiskFilter || 'all')
  const fundAmounts = ref({})
  const filteredProducts = computed(() => {
    if (riskFilter.value === 'Low/Medium') {
      return store.productList.filter(item => ['Low', 'Medium'].includes(item.riskLevel))
    }
    if (riskFilter.value === 'all') return store.productList
    return store.productList.filter(item => item.riskLevel === riskFilter.value)
  })
  function formatMoney (n) {
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  function handleBuyFund (fundId) {
    const amt = Number(fundAmounts.value[fundId])
    if (!amt || amt < 10 || amt > store.deposit.balance) return
    store.buyFund(fundId, amt)
    fundAmounts.value[fundId] = ''
  }
  function handleBuyProduct (p) {
    store.selectHighestReturnProduct(p.id)
    store.buyWealthProduct(p)
  }
  function handleRedeem (fundId) {
    store.redeemFund(fundId)
  }
  function applyRiskFilter (value) {
    store.filterByRiskLevel(value)
  }
  onMounted(() => {
    store.navigateToWealthProducts()
  })
</script>
<style scoped>
.wealth-page { padding: 16px 16px 80px; max-width: 600px; margin: 0 auto; }
.page-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; }
.tabs-bar { margin-bottom: 16px; }
.risk-filter { margin-bottom: 12px; }
.fund-list, .product-list, .held-list { display: flex; flex-direction: column; gap: 12px; }
.fund-card, .product-card, .held-card { border-radius: 12px; }
.fund-header { display: flex; justify-content: space-between; align-items: center; }
.fund-name { font-weight: 700; font-size: 16px; }
.fund-nv { font-size: 14px; color: #666; }
.product-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.product-tags { display: flex; gap: 6px; }
.product-name { font-weight: 700; font-size: 16px; }
.product-stats { display: flex; justify-content: space-between; }
.product-stats .label { font-size: 11px; color: #999; }
.product-stats .value { font-size: 14px; font-weight: 600; margin-top: 2px; }
.product-stats .value.yield { color: #4caf50; font-size: 18px; }
.held-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.held-stats { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
.held-stats .label { font-size: 11px; color: #999; }
.held-stats .value { font-size: 14px; font-weight: 600; margin-top: 2px; }
.held-stats .value.yield { color: #4caf50; }
.empty-held { text-align: center; padding: 32px; color: #999; }
.empty-text { margin-top: 8px; }
</style>
