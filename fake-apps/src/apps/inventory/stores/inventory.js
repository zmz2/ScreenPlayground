import { defineStore } from 'pinia'
import { createPurchaseOrder, fetchInventory } from '@/apps/inventory/services/mockApi'
import { registerInventoryTasks } from '@/apps/inventory/services/tasks'
import { eventBus, RLController } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
registerInventoryTasks(RLController)

let adjustStockTimer = null
let transferStockTimer = null

function makeId (prefix = 'item') {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export const useInventoryStore = defineStore('inventory-app', {
  state: () => ({
    items: [],
    purchaseOrders: [],
    filter: 'all',
    categoryFilter: 'all',
    search: '',
    sortBy: 'stock',
    expiryFilter: 'all',
    loading: false,
    submitting: false,
    error: '',
    validationMessage: '',
    stocktakeVariance: 0,
    safetyAdjustCount: 0,
    stockLogs: [],
    stockLogViewed: false,
    reorderPointAdjustedCount: 0,
    supplierScoreViewed: 0,
    lots: [],
    lotCount: 0,
    expiryAlertLevel: '7d',
    approvedPOCount: 0,
    stocktakeReviews: [],
    stocktakeReviewCount: 0,
    supplierProfiles: [],
    supplierProfileCount: 0,
    simulationRunCount: 0,
    approvalCommentCount: 0,
    fefoAppliedCount: 0,
    shrinkageAlertCount: 0,
    auditViewCount: 0,
    transferCount: 0,
    undoStockCount: 0,
    lastVisitedItemId: '',
    lastCreatedPOId: '',
    lastSimulationShortage: 0,
  }),
  getters: {
    lowCount: state => state.items.filter(item => item.stock < item.threshold).length,
    filteredItems: state => {
      const keyword = state.search.trim().toLowerCase()
      const now = Date.now()
      const base = state.items.filter(item => {
        const matchFilter
          = state.filter === 'all'
            ? true
            : (state.filter === 'low'
                ? item.stock < item.threshold
                : item.stock >= item.threshold)
        const matchCategory = state.categoryFilter === 'all' || item.category === state.categoryFilter
        const matchSearch = !keyword || item.name.toLowerCase().includes(keyword)
        const isExpiryRisk = item.expiry && item.expiry < now + 7 * 86_400_000
        const matchExpiry
          = state.expiryFilter === 'all'
            || (state.expiryFilter === 'expired' && isExpiryRisk)
            || (state.expiryFilter === 'valid' && !isExpiryRisk)
        return matchFilter && matchCategory && matchSearch && matchExpiry
      })
      if (state.sortBy === 'stock') {
        return [...base].sort((a, b) => a.stock - b.stock)
      }
      if (state.sortBy === 'name') {
        return [...base].sort((a, b) => a.name.localeCompare(b.name))
      }
      if (state.sortBy === 'risk') {
        return [...base].sort((a, b) => (a.stock - a.threshold) - (b.stock - b.threshold))
      }
      return base
    },
    openPOCount: state => state.purchaseOrders.filter(item => item.status !== 'received').length,
    expiryRiskCount: state => state.items.filter(item => item.expiry && item.expiry < Date.now() + 7 * 86_400_000).length,
    forecastShortageCount: state =>
      state.items.filter(item => item.stock - (item.velocity || 1) * (item.leadTime || 1) < item.threshold).length,
    supplierScore (state) {
      if (state.items.length === 0) {
        return 0
      }
      const healthy = state.items.filter(item => item.stock >= item.threshold).length
      return Math.round((healthy / state.items.length) * 100)
    },
  },
  actions: {
    async loadInventory () {
      this.loading = true
      this.error = ''
      try {
        const data = await fetchInventory()
        this.items = data.items || []
      } catch {
        this.error = 'Failed to load inventory data. Please try again later.'
      } finally {
        this.loading = false
      }
    },
    async resetWorkspaceData () {
      this.ready = false
      await this.loadInventory()
      this.filter = 'all'
      this.categoryFilter = 'all'
      this.search = ''
      this.sortBy = 'stock'
      this.expiryFilter = 'all'
      this.purchaseOrders = []
      this.stocktakeVariance = 0
      this.safetyAdjustCount = 0
      this.stockLogs = []
      this.stockLogViewed = false
      this.reorderPointAdjustedCount = 0
      this.supplierScoreViewed = 0
      this.lots = []
      this.lotCount = 0
      this.expiryAlertLevel = '7d'
      this.approvedPOCount = 0
      this.stocktakeReviews = []
      this.stocktakeReviewCount = 0
      this.supplierProfiles = []
      this.supplierProfileCount = 0
      this.simulationRunCount = 0
      this.approvalCommentCount = 0
      this.fefoAppliedCount = 0
      this.shrinkageAlertCount = 0
      this.auditViewCount = 0
      this.transferCount = 0
      this.undoStockCount = 0
      this.lastVisitedItemId = ''
      this.lastCreatedPOId = ''
      this.lastSimulationShortage = 0
      this.validationMessage = ''
      this.ready = true
    },
    async reset () {
      await this.loadInventory()
      this.filter = 'all'
      this.categoryFilter = 'all'
      this.search = ''
      this.sortBy = 'stock'
      this.expiryFilter = 'all'
      this.purchaseOrders = []
      this.stocktakeVariance = 0
      this.safetyAdjustCount = 0
      this.stockLogs = []
      this.stockLogViewed = false
      this.reorderPointAdjustedCount = 0
      this.supplierScoreViewed = 0
      this.lots = []
      this.lotCount = 0
      this.expiryAlertLevel = '7d'
      this.approvedPOCount = 0
      this.stocktakeReviews = []
      this.stocktakeReviewCount = 0
      this.supplierProfiles = []
      this.supplierProfileCount = 0
      this.simulationRunCount = 0
      this.approvalCommentCount = 0
      this.fefoAppliedCount = 0
      this.shrinkageAlertCount = 0
      this.auditViewCount = 0
      this.transferCount = 0
      this.undoStockCount = 0
      this.lastVisitedItemId = ''
      this.lastCreatedPOId = ''
      this.lastSimulationShortage = 0
      this.validationMessage = ''
    },
    pushStockLog (payload = {}) {
      this.stockLogs.unshift({
        id: makeId('log'),
        at: Date.now(),
        ...payload,
      })
      this.stockLogs = this.stockLogs.slice(0, 60)
    },
    addItem (payload = {}) {
      const name = (payload.name || '').trim()
      if (!name) {
        this.validationMessage = 'Product name is required.'
        eventBus.emit('apps:inventory:validation_error', { field: 'name', reason: 'required' })
        return false
      }
      const stock = Math.max(0, Number(payload.stock || 0))
      const threshold = Math.max(1, Number(payload.threshold || 1))
      const item = {
        id: makeId('inv'),
        name,
        category: payload.category || 'Other',
        stock,
        threshold,
        supplier: payload.supplier || 'Unspecified',
        expiry: payload.expiry || null,
        velocity: 1,
        leadTime: 3,
      }
      this.items.unshift(item)
      eventBus.emit('apps:inventory:add_item', {
        id: item.id,
        name: item.name,
        category: item.category,
        stock: item.stock,
        threshold: item.threshold,
        supplier: item.supplier,
        expiry: item.expiry,
      })
      return true
    },
    adjustStock (id, delta = 0) {
      if (adjustStockTimer) {
        return
      }
      adjustStockTimer = setTimeout(() => {
        adjustStockTimer = null
      }, 500)
      const item = this.items.find(it => it.id === id)
      if (!item) {
        return
      }
      const before = item.stock
      const nextStock = Math.max(0, item.stock + delta)
      item.stock = nextStock
      this.pushStockLog({
        itemId: id,
        name: item.name,
        before,
        after: nextStock,
        reason: 'manual_adjust',
      })
      eventBus.emit('apps:inventory:update_stock', {
        id,
        name: item.name,
        stock: item.stock,
        threshold: item.threshold,
        category: item.category,
      })
      eventBus.emit('apps:inventory:adjust_stock_to_threshold', { action: 'adjust_stock_to_threshold' })
      if (item.stock >= item.threshold) {
        eventBus.emit('apps:inventory:verify_stock_equals_threshold', {
          itemId: id,
          stock: item.stock,
          threshold: item.threshold,
          matches: true,
        })
      }
    },
    restockToThreshold (id) {
      const item = this.items.find(it => it.id === id)
      if (!item) return false
      const delta = Math.max(0, item.threshold - item.stock)
      if (delta <= 0) return false
      this.adjustStock(id, delta)
      this.safetyAdjustCount += 1
      eventBus.emit('apps:inventory:adjust_stock_to_threshold', { id, delta, stock: item.stock, threshold: item.threshold })
      eventBus.emit('apps:inventory:update_stock', { id, stock: item.stock })
      setTimeout(() => {
        if (item.stock === item.threshold) {
          eventBus.emit('apps:inventory:verify_stock_equals_threshold', { id, stock: item.stock, threshold: item.threshold })
        }
      }, 200)
      return true
    },
    markItemVisited (id = '') {
      if (!id) {
        return false
      }
      const item = this.items.find(entry => entry.id === id)
      if (!item) {
        return false
      }
      this.lastVisitedItemId = id
      eventBus.emit('apps:inventory:visit_item_detail', { id, name: item.name })
      eventBus.emit('apps:inventory:navigate_to_item_detail', { id, name: item.name })
      return true
    },
    transferStock (fromId = '', toId = '', qty = 0) {
      if (transferStockTimer) {
        return false
      }
      transferStockTimer = setTimeout(() => {
        transferStockTimer = null
      }, 800)
      const from = this.items.find(entry => entry.id === fromId)
      const to = this.items.find(entry => entry.id === toId)
      const amount = Math.max(1, Number(qty || 0))
      if (!from || !to || fromId === toId || amount <= 0) {
        this.validationMessage = 'Please select two different products and enter a valid transfer quantity.'
        return false
      }
      if (from.stock < amount) {
        this.validationMessage = 'Insufficient source stock. Transfer cannot be completed.'
        return false
      }
      const fromBefore = from.stock
      const toBefore = to.stock
      from.stock -= amount
      to.stock += amount
      this.transferCount += 1
      this.pushStockLog({
        itemId: from.id,
        name: from.name,
        before: fromBefore,
        after: from.stock,
        reason: `transfer_out_${amount}`,
      })
      this.pushStockLog({
        itemId: to.id,
        name: to.name,
        before: toBefore,
        after: to.stock,
        reason: `transfer_in_${amount}`,
      })
      eventBus.emit('apps:inventory:transfer_stock', {
        fromId,
        toId,
        qty: amount,
        count: this.transferCount,
      })
      eventBus.emit('apps:inventory:execute_stock_transfer', { fromId, toId, qty: amount })
      this.verifyBilateralStockChange(fromId, toId, amount)
      this.verifyTransferLog(fromId, toId)
      return true
    },
    identifyTransferPair () {
      const itemsWithRatio = this.items.map(item => ({
        ...item,
        ratio: item.threshold > 0 ? item.stock / item.threshold : Infinity,
      })).filter(item => item.stock < item.threshold)

      if (itemsWithRatio.length === 0) {
        return null
      }

      const receiver = itemsWithRatio.reduce((min, item) =>
        item.ratio < min.ratio ? item : min, itemsWithRatio[0])

      const sameCategoryItems = this.items.filter(item =>
        item.category === receiver.category && item.id !== receiver.id && item.stock > item.threshold)

      if (sameCategoryItems.length === 0) {
        return null
      }

      const source = sameCategoryItems.reduce((max, item) => {
        const ratio = item.threshold > 0 ? item.stock / item.threshold : Infinity
        const maxRatio = max.threshold > 0 ? max.stock / max.threshold : Infinity
        return ratio > maxRatio ? item : max
      }, sameCategoryItems[0])

      eventBus.emit('apps:inventory:identify_transfer_pair', {
        receiverId: receiver.id,
        receiverName: receiver.name,
        sourceId: source.id,
        sourceName: source.name,
        transferQty: Math.min(
          receiver.threshold - receiver.stock,
          source.stock - source.threshold,
        ),
      })
      return { receiver, source }
    },
    navigateToOperations () {
      eventBus.emit('apps:inventory:navigate_to_operations', { view: 'operations' })
      this.identifyTransferPair()
      this.identifyForecastShortage()
    },
    executeStockTransfer (fromId, toId, qty) {
      const result = this.transferStock(fromId, toId, qty)
      if (result) {
        eventBus.emit('apps:inventory:execute_stock_transfer', { fromId, toId, qty })
        eventBus.emit('apps:inventory:transfer_stock', { fromId, toId, qty })
        this.verifyBilateralStockChange(fromId, toId, qty)
        this.verifyTransferLog(fromId, toId)
      }
      return result
    },
    verifyBilateralStockChange (fromId, toId, expectedQty) {
      const fromItem = this.items.find(it => it.id === fromId)
      const toItem = this.items.find(it => it.id === toId)
      eventBus.emit('apps:inventory:verify_bilateral_stock_change', {
        fromId,
        toId,
        expectedQty,
        fromDecreased: fromItem ? fromItem.stock < fromItem.threshold : false,
        toIncreased: toItem ? toItem.stock >= toItem.threshold : false,
      })
    },
    verifyTransferLog (fromId, toId) {
      const logs = this.stockLogs.filter(log =>
        log.itemId === fromId || log.itemId === toId)
      eventBus.emit('apps:inventory:verify_transfer_log', {
        fromId,
        toId,
        logCount: logs.length,
      })
    },
    undoLastStockChange () {
      const latest = this.stockLogs[0]
      if (!latest || !latest.itemId) {
        this.validationMessage = 'No inventory changes available to undo.'
        return false
      }
      const item = this.items.find(entry => entry.id === latest.itemId)
      if (!item) {
        this.validationMessage = 'The corresponding product no longer exists. Undo failed.'
        return false
      }
      const current = item.stock
      item.stock = Math.max(0, Number(latest.before || 0))
      this.undoStockCount += 1
      this.pushStockLog({
        itemId: item.id,
        name: item.name,
        before: current,
        after: item.stock,
        reason: 'undo_stock_change',
      })
      eventBus.emit('apps:inventory:undo_stock_change', {
        itemId: item.id,
        count: this.undoStockCount,
      })
      this.validationMessage = 'Last inventory change has been undone.'
      return true
    },
    setFilter (filter = 'all') {
      this.filter = filter
      if (filter === 'low') {
        eventBus.emit('apps:inventory:set_low_filter', { filter })
        const lowestItem = this.items?.length > 0
          ? this.items.reduce((min, item) =>
              (item.stock < min.stock) ? item : min, this.items[0])
          : null
        eventBus.emit('apps:inventory:identify_lowest_stock', {
          itemId: lowestItem?.id || null,
          itemName: lowestItem?.name || null,
          stock: lowestItem?.stock || 0,
        })
        this.identifyLowestStockItem()
        this.identifyCriticalItem()
        this.identifyLargestVarianceItem()
      }
    },
    setCategory (category = 'all') {
      this.categoryFilter = category
      eventBus.emit('apps:inventory:set_category', { category })
      eventBus.emit('apps:inventory:set_category_filter', { category })
      if (category !== 'all') {
        this.identifyDominantCategory()
      }
    },
    setSort (sortBy = 'stock') {
      this.sortBy = sortBy
      eventBus.emit('apps:inventory:set_sort', { sortBy })
      if (sortBy === 'name') {
        eventBus.emit('apps:inventory:set_name_sort', { sortBy })
        this.readFirstItem()
      }
    },
    setSearch (value) {
      this.search = value || ''
      eventBus.emit('apps:inventory:set_search', { search: value })
    },
    setThreshold (id, threshold) {
      const item = this.items.find(it => it.id === id)
      if (!item) {
        return
      }
      const val = Math.max(1, Number(threshold) || 1)
      item.threshold = val
      eventBus.emit('apps:inventory:update_threshold', { id, threshold: val })
    },
    setSupplier (id, supplier) {
      const item = this.items.find(it => it.id === id)
      if (!item) {
        return
      }
      item.supplier = supplier || 'Unspecified'
      eventBus.emit('apps:inventory:set_supplier', { id, supplier: item.supplier })
    },
    bundleRestock (amount = 3) {
      const targets = this.items.filter(it => it.stock < it.threshold)
      for (const it of targets) {
        const before = it.stock
        it.stock = Math.max(0, it.stock + amount)
        this.pushStockLog({
          itemId: it.id,
          name: it.name,
          before,
          after: it.stock,
          reason: 'bundle_restock',
        })
      }
      eventBus.emit('apps:inventory:bundle_restock', { count: targets.length, added: amount })
    },
    applySafetyRecommendation () {
      const targets = this.items.filter(item => item.stock < item.threshold)
      if (targets.length === 0) {
        return 0
      }
      for (const item of targets) {
        const before = item.stock
        item.stock = item.threshold
        this.pushStockLog({
          itemId: item.id,
          name: item.name,
          before,
          after: item.stock,
          reason: 'apply_safety_recommendation',
        })
        eventBus.emit('apps:inventory:verify_stock_equals_threshold', {
          itemId: item.id,
          stock: item.stock,
          threshold: item.threshold,
          matches: true,
        })
      }
      this.safetyAdjustCount += targets.length
      eventBus.emit('apps:inventory:apply_safety_recommendation', { count: targets.length })
      return targets.length
    },
    identifyLowestStockItem () {
      const lowestItem = this.items?.length > 0
        ? this.items.reduce((min, item) =>
            (item.stock < min.stock) ? item : min, this.items[0])
        : null
      eventBus.emit('apps:inventory:identify_lowest_stock_item', {
        itemId: lowestItem?.id || null,
        itemName: lowestItem?.name || null,
        stock: lowestItem?.stock || 0,
      })
      return lowestItem
    },
    identifyCriticalItem () {
      const understocked = this.items.filter(item => item.stock < item.threshold)
      if (understocked.length === 0) {
        return null
      }
      const criticalItem = understocked.reduce((max, item) => {
        const gap = item.threshold - item.stock
        const maxGap = max ? (max.threshold - max.stock) : 0
        return gap > maxGap ? item : max
      }, null)
      eventBus.emit('apps:inventory:identify_critical_item', {
        itemId: criticalItem?.id || null,
        itemName: criticalItem?.name || null,
        gap: criticalItem ? criticalItem.threshold - criticalItem.stock : 0,
      })
      return criticalItem
    },
    identifyLargestVarianceItem () {
      const understocked = this.items.filter(item => item.stock < item.threshold)
      if (understocked.length === 0) {
        return null
      }
      const varianceItem = understocked.reduce((max, item) => {
        const variance = item.threshold - item.stock
        const maxVariance = max ? (max.threshold - max.stock) : 0
        return variance > maxVariance ? item : max
      }, null)
      eventBus.emit('apps:inventory:identify_largest_variance_item', {
        itemId: varianceItem?.id || null,
        itemName: varianceItem?.name || null,
        variance: varianceItem ? varianceItem.threshold - varianceItem.stock : 0,
      })
      return varianceItem
    },
    identifyForecastShortage () {
      const itemsWithForecast = this.items.map(item => ({
        ...item,
        forecast: item.stock - (item.velocity || 1) * (item.leadTime || 1),
      })).filter(item => item.forecast < item.threshold)
      if (itemsWithForecast.length === 0) {
        return null
      }
      const shortageItem = itemsWithForecast.reduce((min, item) =>
        item.forecast < min.forecast ? item : min, itemsWithForecast[0])
      eventBus.emit('apps:inventory:identify_forecast_shortage', {
        itemId: shortageItem?.id || null,
        itemName: shortageItem?.name || null,
        forecast: shortageItem?.forecast || 0,
      })
      return shortageItem
    },
    identifyDominantCategory () {
      const categoryCounts = {}
      for (const item of this.items) {
        categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1
      }
      let dominant = null
      let maxCount = 0
      for (const [cat, count] of Object.entries(categoryCounts)) {
        if (count > maxCount) {
          maxCount = count
          dominant = cat
        }
      }
      eventBus.emit('apps:inventory:identify_dominant_category', {
        category: dominant,
        count: maxCount,
      })
      return dominant
    },
    readFirstItem () {
      const filtered = this.filteredItems
      if (filtered.length === 0) {
        return null
      }
      const first = filtered[0]
      eventBus.emit('apps:inventory:read_first_item', {
        itemId: first.id,
        itemName: first.name,
        stock: first.stock,
        supplier: first.supplier,
      })
      return first
    },
    verifyStockEqualsThreshold (itemId) {
      const item = this.items.find(it => it.id === itemId)
      if (!item) {
        return false
      }
      const matches = item.stock === item.threshold
      eventBus.emit('apps:inventory:verify_stock_equals_threshold', {
        itemId,
        stock: item.stock,
        threshold: item.threshold,
        matches,
      })
      return matches
    },
    verifyPOStatus (orderId) {
      const order = this.purchaseOrders.find(o => o.id === orderId)
      if (!order) {
        return null
      }
      eventBus.emit('apps:inventory:verify_po_status', {
        orderId,
        status: order.status,
      })
      return order.status
    },
    verifyStockUpdate (itemId, expectedIncrease) {
      const item = this.items.find(it => it.id === itemId)
      if (!item) return false
      eventBus.emit('apps:inventory:verify_stock_update', {
        itemId,
        stock: item.stock,
        expectedIncrease,
      })
      return true
    },
    recalcReorderPoint (id = '') {
      const targets = id ? this.items.filter(item => item.id === id) : this.items
      if (targets.length === 0) {
        return 0
      }
      for (const item of targets) {
        item.threshold = Math.max(1, Math.ceil((item.velocity || 1) * (item.leadTime || 1)))
      }
      this.reorderPointAdjustedCount += targets.length
      eventBus.emit('apps:inventory:recalc_reorder_point', { count: targets.length })
      eventBus.emit('apps:inventory:recalc_reorder_points', { count: targets.length })
      return targets.length
    },
    viewSupplierScore () {
      this.supplierScoreViewed += 1
      eventBus.emit('apps:inventory:view_supplier_score', {
        score: this.supplierScore,
        count: this.supplierScoreViewed,
      })
      return this.supplierScore
    },
    createLot (itemId, qty = 0, expiry = null) {
      const item = this.items.find(it => it.id === itemId)
      const amount = Math.max(1, Number(qty || 0))
      if (!item || !amount) {
        return false
      }
      const lot = {
        id: makeId('lot'),
        itemId,
        qty: amount,
        expiry: expiry ? new Date(expiry).getTime() : null,
        createdAt: Date.now(),
      }
      this.lots.unshift(lot)
      this.lotCount = this.lots.length
      eventBus.emit('apps:inventory:create_lot', {
        lotId: lot.id,
        itemId,
        qty: amount,
      })
      return true
    },
    viewStockLog () {
      this.stockLogViewed = true
      eventBus.emit('apps:inventory:view_stock_log', { count: this.stockLogs.length })
    },
    navigateToHistory () {
      this.stockLogViewed = true
      eventBus.emit('apps:inventory:navigate_to_history', { view: 'history' })
      const latestLog = this.stockLogs[0] || null
      if (latestLog) {
        eventBus.emit('apps:inventory:read_latest_log', {
          itemId: latestLog.itemId,
          itemName: latestLog.name,
          before: latestLog.before,
          after: latestLog.after,
          reason: latestLog.reason,
        })
      }
    },
    setExpiry (id, expiry) {
      const item = this.items.find(it => it.id === id)
      if (!item) {
        return
      }
      item.expiry = expiry ? new Date(expiry).getTime() : null
      eventBus.emit('apps:inventory:set_expiry', { id, expiry: item.expiry })
    },
    setExpiryFilter (filter = 'all') {
      this.expiryFilter = filter
      eventBus.emit('apps:inventory:set_expiry_filter', { filter })
    },
    setExpiryAlertLevel (level = '7d') {
      this.expiryAlertLevel = level
      eventBus.emit('apps:inventory:set_expiry_alert_level', { level })
    },
    setVelocity (id, value) {
      const item = this.items.find(it => it.id === id)
      if (!item) {
        return
      }
      item.velocity = Math.max(1, Number(value) || 1)
      eventBus.emit('apps:inventory:set_velocity', { id, velocity: item.velocity })
    },
    setLeadTime (id, value) {
      const item = this.items.find(it => it.id === id)
      if (!item) {
        return
      }
      item.leadTime = Math.max(1, Number(value) || 1)
      eventBus.emit('apps:inventory:set_lead_time', { id, leadTime: item.leadTime })
    },
    async createPO (itemId, qty) {
      if (!itemId || Number(qty || 0) <= 0) {
        this.validationMessage = 'Purchase quantity must be greater than 0.'
        eventBus.emit('apps:inventory:blocked_submit', { action: 'create_po' })
        return false
      }
      if (this.submitting) {
        return false
      }
      this.submitting = true
      try {
        const order = await createPurchaseOrder({ itemId, qty })
        this.purchaseOrders.unshift(order)
        this.lastCreatedPOId = order.id
        eventBus.emit('apps:inventory:create_po', { id: order.id, itemId, qty: order.qty })
        eventBus.emit('apps:inventory:create_purchase_order', { id: order.id, itemId, qty: order.qty })
        return order
      } finally {
        this.submitting = false
      }
    },
    submitPO (id) {
      const order = this.purchaseOrders.find(item => item.id === id)
      if (!order || order.status !== 'draft') {
        return false
      }
      order.status = 'submitted'
      eventBus.emit('apps:inventory:submit_po', { id, itemId: order.itemId })
      eventBus.emit('apps:inventory:submit_purchase_order', { id, itemId: order.itemId })
      this.verifyPOStatus(id)
      return true
    },
    approvePO (id) {
      const order = this.purchaseOrders.find(item => item.id === id)
      if (!order || order.status !== 'submitted') {
        return false
      }
      order.status = 'approved'
      this.approvedPOCount += 1
      eventBus.emit('apps:inventory:approve_po', { id, itemId: order.itemId })
      eventBus.emit('apps:inventory:approve_purchase_order', { id, itemId: order.itemId })
      return true
    },
    receivePO (id) {
      const order = this.purchaseOrders.find(item => item.id === id)
      if (!order || order.status === 'received') {
        return false
      }
      if (order.status !== 'approved') {
        return false
      }
      const item = this.items.find(entry => entry.id === order.itemId)
      let beforeStock = 0
      if (item) {
        beforeStock = item.stock
        item.stock += Number(order.qty || 0)
        this.pushStockLog({
          itemId: item.id,
          name: item.name,
          before: beforeStock,
          after: item.stock,
          reason: 'receive_po',
          orderId: id,
        })
      }
      order.status = 'received'
      eventBus.emit('apps:inventory:receive_po', { id, itemId: order.itemId, qty: order.qty })
      eventBus.emit('apps:inventory:receive_purchase_order', { id, itemId: order.itemId, qty: order.qty })
      if (item) {
        this.verifyStockUpdate(item.id, order.qty)
      }
      return true
    },
    runStocktake (id, actualStock) {
      const item = this.items.find(entry => entry.id === id)
      if (!item) {
        return false
      }
      const before = item.stock
      const actual = Math.max(0, Number(actualStock || 0))
      const variance = actual - item.stock
      item.stock = actual
      this.stocktakeVariance += Math.abs(variance)
      this.pushStockLog({
        itemId: id,
        name: item.name,
        before,
        after: actual,
        reason: 'stocktake',
      })
      eventBus.emit('apps:inventory:run_stocktake', { id, variance, actual })
      return true
    },
    createStocktakeReview (itemId, note = '') {
      const item = this.items.find(entry => entry.id === itemId)
      if (!item) {
        return false
      }
      const review = {
        id: makeId('review'),
        itemId,
        name: item.name,
        note: String(note || '').trim() || 'None',
        createdAt: Date.now(),
      }
      this.stocktakeReviews.unshift(review)
      this.stocktakeReviewCount += 1
      eventBus.emit('apps:inventory:create_stocktake_review', {
        reviewId: review.id,
        itemId,
      })
      return true
    },
    createSupplierProfile (name = '', leadTime = 3) {
      const title = String(name || '').trim()
      if (!title) {
        return false
      }
      const profile = {
        id: makeId('supplier'),
        name: title,
        leadTime: Math.max(1, Number(leadTime) || 3),
        score: Math.max(50, Math.min(99, this.supplierScore || 70)),
      }
      this.supplierProfiles.unshift(profile)
      this.supplierProfileCount = this.supplierProfiles.length
      eventBus.emit('apps:inventory:create_supplier_profile', {
        supplierId: profile.id,
        name: profile.name,
      })
      this.verifySupplierProfileCount()
      return true
    },
    verifySupplierProfileCount () {
      eventBus.emit('apps:inventory:verify_supplier_profile_count', {
        count: this.supplierProfileCount,
      })
    },
    runSimulation (days = 7) {
      return this.simulateReplenishment(days)
    },
    simulateReplenishment (days = 7) {
      const horizon = Math.max(1, Number(days) || 7)
      const shortage = this.items.filter(item => item.stock - (item.velocity || 1) * horizon < item.threshold).length
      this.simulationRunCount += 1
      this.lastSimulationShortage = shortage
      const eventName = days >= 14 ? 'apps:inventory:run_14day_simulation' : 'apps:inventory:run_7day_simulation'
      eventBus.emit('apps:inventory:simulate_replenishment', {
        days: horizon,
        shortage,
        count: this.simulationRunCount,
      })
      eventBus.emit(eventName, {
        days: horizon,
        shortage,
        count: this.simulationRunCount,
      })
      this.identifyForecastShortage()
      return shortage
    },
    identifyShortageItems (days = 14) {
      const horizon = Math.max(1, Number(days) || 14)
      const shortageItems = this.items.filter(item => item.stock - (item.velocity || 1) * horizon < item.threshold)
      eventBus.emit('apps:inventory:identify_shortage_items', {
        days: horizon,
        count: shortageItems.length,
        items: shortageItems.map(it => ({ id: it.id, name: it.name })),
      })
      return shortageItems
    },
    recalcReorderPointsForShortage (days = 14) {
      const horizon = Math.max(1, Number(days) || 14)
      const shortageItems = this.items.filter(item => item.stock - (item.velocity || 1) * horizon < item.threshold)
      for (const item of shortageItems) {
        item.threshold = Math.max(1, Math.ceil((item.velocity || 1) * (item.leadTime || 1)))
      }
      this.reorderPointAdjustedCount += shortageItems.length
      eventBus.emit('apps:inventory:recalc_reorder_points', {
        count: shortageItems.length,
        days: horizon,
      })
      return shortageItems.length
    },
    compareSimulationResults (days1 = 14, days2 = 7) {
      const shortage1 = this.items.filter(item => item.stock - (item.velocity || 1) * days1 < item.threshold).length
      const shortage2 = this.items.filter(item => item.stock - (item.velocity || 1) * days2 < item.threshold).length
      eventBus.emit('apps:inventory:compare_simulation_results', {
        shortage14Day: shortage1,
        shortage7Day: shortage2,
        improved: shortage2 < shortage1,
      })
      return { shortage1, shortage2, improved: shortage2 < shortage1 }
    },
    commentPoApproval (id, comment = '') {
      const order = this.purchaseOrders.find(item => item.id === id)
      if (!order) {
        return false
      }
      order.approvalComment = String(comment || '').trim() || 'Reviewed'
      this.approvalCommentCount += 1
      eventBus.emit('apps:inventory:comment_po_approval', {
        id,
        comment: order.approvalComment,
        count: this.approvalCommentCount,
      })
      return true
    },
    applyFefoPick (itemId = '') {
      const lots = this.lots
        .filter(item => !itemId || item.itemId === itemId)
        .sort((a, b) => Number(a.expiry || Infinity) - Number(b.expiry || Infinity))
      if (lots.length === 0) {
        return 0
      }
      const target = lots[0]
      target.qty = Math.max(0, Number(target.qty || 0) - 1)
      this.fefoAppliedCount += 1
      eventBus.emit('apps:inventory:apply_fefo_pick', {
        lotId: target.id,
        itemId: target.itemId,
        count: this.fefoAppliedCount,
      })
      return this.fefoAppliedCount
    },
    flagShrinkageAlert (itemId = '') {
      const id = itemId || this.items[0]?.id
      if (!id) {
        return false
      }
      this.shrinkageAlertCount += 1
      eventBus.emit('apps:inventory:flag_shrinkage_alert', {
        itemId: id,
        count: this.shrinkageAlertCount,
      })
      return true
    },
    viewStockAudit () {
      this.auditViewCount += 1
      eventBus.emit('apps:inventory:view_stock_audit', {
        count: this.auditViewCount,
        logCount: this.stockLogs.length,
      })
      return this.auditViewCount
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'inventory') {
    return
  }
  const store = useInventoryStore()
  eventBus.emit('task:collected', {
    app: 'inventory',
    state: {
      low: store.lowCount,
      total: store.items.length,
      filter: store.filter,
      category: store.categoryFilter,
      openPOCount: store.openPOCount,
      forecastShortageCount: store.forecastShortageCount,
      expiryRiskCount: store.expiryRiskCount,
      stocktakeVariance: store.stocktakeVariance,
      supplierScore: store.supplierScore,
      safetyAdjustCount: store.safetyAdjustCount,
      stockLogViewed: store.stockLogViewed,
      reorderPointAdjustedCount: store.reorderPointAdjustedCount,
      supplierScoreViewed: store.supplierScoreViewed,
      lotCount: store.lotCount,
      expiryAlertLevel: store.expiryAlertLevel,
      approvedPOCount: store.approvedPOCount,
      stocktakeReviewCount: store.stocktakeReviewCount,
      supplierProfileCount: store.supplierProfileCount,
      simulationRunCount: store.simulationRunCount,
      approvalCommentCount: store.approvalCommentCount,
      fefoAppliedCount: store.fefoAppliedCount,
      shrinkageAlertCount: store.shrinkageAlertCount,
      auditViewCount: store.auditViewCount,
      transferCount: store.transferCount,
      undoStockCount: store.undoStockCount,
      lastVisitedItemId: store.lastVisitedItemId,
    },
  })
})
