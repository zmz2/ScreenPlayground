import { defineStore } from 'pinia'
import {
  createOrder,
  fetchOrderDetail,
  fetchSeatBookingSession,
  fetchSeatBookingSessionSnapshot,
  fetchSeatMap,
  fetchShowDetail,
  resetSeatBookingMockSession,
  restoreSeatBookingMockSession,
} from '@/apps/seat-booking/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const paneOptions = new Set(['home', 'show', 'checkout', 'order', 'history'])
const holdDurationSec = 240
let holdTimer = null

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

const STORAGE_KEY = 'seat-booking-draft'

function saveDraftToStorage (store) {
  try {
    const draft = {
      selectedShowId: store.selectedShowId,
      selectedDateKey: store.selectedDateKey,
      selectedShowtimeId: store.selectedShowtimeId,
      selectedSeats: store.selectedSeats,
      snacks: store.snacks,
      selectedBundleId: store.selectedBundleId,
      coupon: store.coupon,
      totals: store.totals,
      savedAt: Date.now(),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // localStorage may be unavailable
  }
}

function loadDraftFromStorage () {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return null
    }
    const draft = JSON.parse(raw)
    // Validate draft is not too old (24 hours)
    if (draft.savedAt && Date.now() - draft.savedAt > 24 * 60 * 60 * 1000) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }
    return draft
  } catch {
    return null
  }
}

function clearDraftFromStorage () {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

function makeId (prefix = 'seat-booking') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)}`
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('en-US', { hour12: false })
}

function defaultTotals () {
  return {
    seatTotal: 0,
    snackTotal: 0,
    bundleFee: 0,
    discount: 0,
    total: 0,
  }
}

function createBaseState () {
  return {
    sessionActive: false,
    loading: false,
    error: '',
    sessionMeta: {
      sessionTag: '',
      venueLabel: '',
      businessLabel: '',
      deskNote: '',
      marquee: '',
      accent: '#d2693e',
      openedAt: '',
      hotlineText: '',
      dateOptions: [],
      featuredShowId: '',
    },
    currentPane: 'home',
    shows: [],
    notices: [],
    orders: [],
    snackOptions: [],
    bundleOptions: [],
    filters: {
      genre: 'all',
      format: 'all',
      keyword: '',
    },
    selectedDateKey: '',
    selectedShowId: '',
    selectedShowtimeId: '',
    selectedOrderId: '',
    seatMap: {
      rows: 0,
      cols: 0,
      seats: [],
    },
    selectedSeats: [],
    snacks: [],
    selectedBundleId: '',
    coupon: '',
    couponValid: null,
    holdRemainingSec: 0,
    holdWarningShown: false,
    order: null,
    orderSubmitting: false,
    activityFeed: [],
    actionHistory: [],
    lastActionText: '',
    restoredCount: 0,
    priceBreakdownViewed: 0,
    priceCalendarViewed: 0,
    seatPreference: 'Center',
    bundleCompareCount: 0,
    priceChangeConfirmCount: 0,
    orderIdCopyCount: 0,
    policyViewedCount: 0,
    waitlistJoinCount: 0,
    priceAlertViewCount: 0,
    splitPaymentCount: 0,
    transferCodeCount: 0,
    watchShowCount: 0,
    rebookCount: 0,
    lastTransferCode: '',
    totals: defaultTotals(),
  }
}

function routeForStore (store, pane = '') {
  const targetPane = paneOptions.has(pane) ? pane : store.currentPane
  if (targetPane === 'show' && store.selectedShowId) {
    return `/apps/seat-booking/show/${store.selectedShowId}`
  }
  if (targetPane === 'checkout') {
    return '/apps/seat-booking/checkout'
  }
  if (targetPane === 'order' && store.selectedOrderId) {
    return `/apps/seat-booking/order/${store.selectedOrderId}`
  }
  if (targetPane === 'history') {
    return '/apps/seat-booking/history'
  }
  return '/apps/seat-booking'
}

function currentDateLabel (store) {
  return store.sessionMeta.dateOptions.find(item => item.key === store.selectedDateKey)?.label || 'Date not selected'
}

function summarizeSnapshot (store = {}) {
  const show = (store.shows || []).find(item => item.id === store.selectedShowId) || (store.shows || [])[0] || null
  const showtime = show?.showtimes?.find(item => item.id === store.selectedShowtimeId) || show?.showtimes?.find(item => item.dateKey === store.selectedDateKey) || null
  return {
    sessionTag: store.sessionMeta?.sessionTag || 'Unnamed Session',
    showTitle: show?.title || 'No show selected',
    showtimeLabel: showtime ? `${showtime.dateLabel} ${showtime.time}` : 'No showtime selected',
    seatCount: Array.isArray(store.selectedSeats) ? store.selectedSeats.length : 0,
    snackCount: Array.isArray(store.snacks) ? store.snacks.reduce((sum, item) => sum + Number(item.qty || 0), 0) : 0,
    orderCount: Array.isArray(store.orders) ? store.orders.length : 0,
    total: Number(store.totals?.total || 0),
  }
}

function serializeSnapshot (store) {
  return {
    sessionActive: store.sessionActive,
    sessionMeta: store.sessionMeta,
    currentPane: store.currentPane,
    selectedDateKey: store.selectedDateKey,
    selectedShowId: store.selectedShowId,
    selectedShowtimeId: store.selectedShowtimeId,
    selectedOrderId: store.selectedOrderId,
    selectedSeats: store.selectedSeats,
    snacks: store.snacks,
    selectedBundleId: store.selectedBundleId,
    coupon: store.coupon,
    couponValid: store.couponValid,
    holdRemainingSec: store.holdRemainingSec,
    order: store.order,
    lastActionText: store.lastActionText,
    restoredCount: store.restoredCount,
  }
}

function pushActivity (store, text, tone = 'info') {
  store.activityFeed = [
    {
      id: makeId('seat-feed'),
      time: nowText(),
      text,
      tone,
    },
    ...(store.activityFeed || []),
  ].slice(0, 14)
}

function restoreSnapshot (store, snapshot = {}) {
  const source = clone(snapshot) || {}
  if (source.dataset) {
    restoreSeatBookingMockSession(source.dataset)
  }
  store.sessionActive = !!source.sessionActive
  store.sessionMeta = clone(source.sessionMeta || createBaseState().sessionMeta)
  store.currentPane = paneOptions.has(source.currentPane) ? source.currentPane : 'home'
  store.shows = Array.isArray(source.shows) ? source.shows.map(item => clone(item)) : []
  store.notices = Array.isArray(source.notices) ? source.notices.map(item => clone(item)) : []
  store.orders = Array.isArray(source.orders) ? source.orders.map(item => clone(item)) : []
  store.snackOptions = Array.isArray(source.snackOptions) ? source.snackOptions.map(item => clone(item)) : []
  store.bundleOptions = Array.isArray(source.bundleOptions) ? source.bundleOptions.map(item => clone(item)) : []
  store.filters = { ...createBaseState().filters, ...source.filters }
  store.selectedDateKey = String(source.selectedDateKey || store.sessionMeta.dateOptions?.[0]?.key || '')
  store.selectedShowId = String(source.selectedShowId || '')
  store.selectedShowtimeId = String(source.selectedShowtimeId || '')
  store.selectedOrderId = String(source.selectedOrderId || source.order?.orderId || '')
  store.seatMap = clone(source.seatMap || { rows: 0, cols: 0, seats: [] })
  store.selectedSeats = Array.isArray(source.selectedSeats) ? source.selectedSeats.map(item => clone(item)) : []
  store.snacks = Array.isArray(source.snacks) ? source.snacks.map(item => clone(item)) : []
  store.selectedBundleId = String(source.selectedBundleId || '')
  store.coupon = String(source.coupon || '')
  store.couponValid = source.couponValid === null ? null : !!source.couponValid
  store.holdRemainingSec = Number(source.holdRemainingSec || 0)
  store.holdWarningShown = !!source.holdWarningShown
  store.order = source.order ? clone(source.order) : null
  store.activityFeed = Array.isArray(source.activityFeed) ? source.activityFeed.map(item => clone(item)) : []
  store.lastActionText = String(source.lastActionText || '')
  store.restoredCount = Number(source.restoredCount || 0)
  store.priceBreakdownViewed = Number(source.priceBreakdownViewed || 0)
  store.priceCalendarViewed = Number(source.priceCalendarViewed || 0)
  store.seatPreference = String(source.seatPreference || 'Center')
  store.bundleCompareCount = Number(source.bundleCompareCount || 0)
  store.priceChangeConfirmCount = Number(source.priceChangeConfirmCount || 0)
  store.orderIdCopyCount = Number(source.orderIdCopyCount || 0)
  store.policyViewedCount = Number(source.policyViewedCount || 0)
  store.waitlistJoinCount = Number(source.waitlistJoinCount || 0)
  store.priceAlertViewCount = Number(source.priceAlertViewCount || 0)
  store.splitPaymentCount = Number(source.splitPaymentCount || 0)
  store.transferCodeCount = Number(source.transferCodeCount || 0)
  store.watchShowCount = Number(source.watchShowCount || 0)
  store.rebookCount = Number(source.rebookCount || 0)
  store.lastTransferCode = String(source.lastTransferCode || '')
  store.totals = clone(source.totals || defaultTotals())
}

function recordHistory (store, { reason = '', title = '', detail = '', route = '', pane = '' } = {}) {
  const entry = {
    id: makeId('seat-history'),
    reason,
    title,
    detail,
    route: route || routeForStore(store, pane),
    pane: paneOptions.has(pane) ? pane : store.currentPane,
    createdAt: nowText(),
    summary: summarizeSnapshot(store),
    state: serializeSnapshot(store),
  }
  store.actionHistory = [entry, ...(store.actionHistory || [])].slice(0, 24)
  return entry
}

function updateTotals (store) {
  const show = store.shows.find(item => item.id === store.selectedShowId)
  const showtime = show?.showtimes?.find(item => item.id === store.selectedShowtimeId)
  const seatTotal = (store.selectedSeats || []).reduce((sum, seat) => {
    const premium = seat.type === 'Premium' ? Number(showtime?.premiumDelta || 0) : 0
    return sum + Number(showtime?.basePrice || 0) + premium
  }, 0)
  const snackTotal = (store.snacks || []).reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)
  const bundle = (store.bundleOptions || []).find(item => item.id === store.selectedBundleId)
  const bundleFee = Number(bundle?.fee || 0)
  const bundleDiscount = Number(bundle?.discount || 0)
  const couponDiscount = store.couponValid ? (store.coupon === 'VIP20' ? 20 : 10) : 0
  const discount = bundleDiscount + couponDiscount
  store.totals = {
    seatTotal,
    snackTotal,
    bundleFee,
    discount,
    total: Math.max(0, seatTotal + snackTotal + bundleFee - discount),
  }
}

function clearDraft (store, { keepShow = true } = {}) {
  store.selectedShowtimeId = ''
  store.seatMap = { rows: 0, cols: 0, seats: [] }
  store.selectedSeats = []
  store.snacks = []
  store.selectedBundleId = ''
  store.coupon = ''
  store.couponValid = null
  store.order = null
  store.selectedOrderId = ''
  store.lastTransferCode = ''
  store.orderSubmitting = false
  store.holdRemainingSec = 0
  store.holdWarningShown = false
  if (!keepShow) {
    store.selectedShowId = ''
  }
  updateTotals(store)
  clearDraftFromStorage()
}

function startHoldTimer (store) {
  if (holdTimer) {
    clearInterval(holdTimer)
    holdTimer = null
  }
  if (store.selectedSeats.length === 0 || store.order) {
    store.holdRemainingSec = 0
    store.holdWarningShown = false
    return
  }
  if (!store.holdRemainingSec) {
    store.holdRemainingSec = holdDurationSec
    store.holdWarningShown = false
  }
  holdTimer = setInterval(() => {
    if (store.orderSubmitting || store.order) {
      return
    }
    if (store.holdRemainingSec <= 1) {
      store.holdRemainingSec = 0
      store.holdWarningShown = false
      clearInterval(holdTimer)
      holdTimer = null
      if (store.selectedSeats.length > 0) {
        store.selectedSeats = []
        updateTotals(store)
        pushActivity(store, 'Seat hold expired. System has cleared current seat selection.', 'warn')
        eventBus.emit('apps:seat-booking:hold_expire', {
          showtimeId: store.selectedShowtimeId,
        })
      }
      return
    }
    store.holdRemainingSec -= 1
    if (store.holdRemainingSec <= 45 && !store.holdWarningShown) {
      store.holdWarningShown = true
      pushActivity(store, `Seat hold entering warning zone. ${store.holdRemainingSec} seconds remaining.`, 'warn')
      eventBus.emit('apps:seat-booking:hold_warning', {
        holdRemainingSec: store.holdRemainingSec,
        showtimeId: store.selectedShowtimeId,
      })
    }
  }, 1000)
}

function stopHoldTimer (store, reset = true) {
  if (holdTimer) {
    clearInterval(holdTimer)
    holdTimer = null
  }
  if (reset && store) {
    store.holdRemainingSec = 0
    store.holdWarningShown = false
  }
}

let submitOrderTimer = null

export const useSeatBookingStore = defineStore('seat-booking-app', {
  state: () => createBaseState(),
  getters: {
    filteredShows (state) {
      const keyword = String(state.filters.keyword || '').trim().toLowerCase()
      return state.shows.filter(show => {
        const matchGenre = state.filters.genre === 'all' || show.genre === state.filters.genre
        const matchFormat = state.filters.format === 'all' || (show.formats || []).includes(state.filters.format)
        const matchKeyword = !keyword || [show.title, show.synopsis, show.moodTag].join(' ').toLowerCase().includes(keyword)
        return matchGenre && matchFormat && matchKeyword
      })
    },
    selectedShow: state => state.shows.find(item => item.id === state.selectedShowId) || null,
    showtimesForDate (state) {
      const show = state.shows.find(item => item.id === state.selectedShowId)
      if (!show) {
        return []
      }
      return (show.showtimes || []).filter(item => item.dateKey === state.selectedDateKey)
    },
    selectedShowtime (state) {
      const show = state.shows.find(item => item.id === state.selectedShowId)
      return show?.showtimes?.find(item => item.id === state.selectedShowtimeId) || null
    },
    selectedBundle: state => state.bundleOptions.find(item => item.id === state.selectedBundleId) || null,
    featuredShow (state) {
      return state.shows.find(item => item.id === state.sessionMeta.featuredShowId) || state.shows[0] || null
    },
    recentOrders: state => state.orders.slice(0, 4),
    dashboardMetrics (state) {
      const showtimes = state.shows.flatMap(show => show.showtimes || [])
      const upcoming = showtimes.filter(item => item.remainingSeats > 0).length
      const hot = showtimes.filter(item => item.sellStatus === 'Low Availability').length
      const sold = state.orders.length
      return {
        showCount: state.shows.length,
        upcoming,
        hot,
        sold,
      }
    },
    snackCount: state => state.snacks.reduce((sum, item) => sum + Number(item.qty || 0), 0),
    seatTypeSummary: state => state.selectedSeats.reduce((acc, seat) => {
      acc[seat.type] = (acc[seat.type] || 0) + 1
      return acc
    }, {}),
    canSubmitPayment (state) {
      return !!state.selectedShowtimeId && state.selectedSeats.length > 0 && state.holdRemainingSec > 0 && !state.orderSubmitting && !state.order
    },
    historyPreview: state => state.actionHistory.slice(0, 5),
    collectState (state) {
      return {
        sessionTag: state.sessionMeta.sessionTag,
        venueLabel: state.sessionMeta.venueLabel,
        pane: state.currentPane,
        selectedShowId: state.selectedShowId,
        selectedShowtimeId: state.selectedShowtimeId,
        selectedOrderId: state.selectedOrderId,
        seatCount: state.selectedSeats.length,
        snackCount: this.snackCount,
        total: state.totals.total,
        orderCount: state.orders.length,
        noticeCount: state.notices.length,
        historyCount: state.actionHistory.length,
        restoredCount: state.restoredCount,
      }
    },
  },
  actions: {
    setCurrentPane (pane = 'home') {
      this.currentPane = paneOptions.has(pane) ? pane : 'home'
    },
    setFilter (payload = {}) {
      const oldFilters = { ...this.filters }
      this.filters = {
        ...this.filters,
        ...payload,
      }
      eventBus.emit('apps:seat-booking:set_filter', { ...this.filters })
      // Emit specific events for genre and format filters
      if (payload.genre && payload.genre !== oldFilters.genre) {
        const genreCounts = new Map()
        for (const show of this.shows) {
          genreCounts.set(show.genre, (genreCounts.get(show.genre) || 0) + 1)
        }
        const maximumCount = Math.max(0, ...genreCounts.values())
        if (payload.genre !== 'all' && genreCounts.get(payload.genre) === maximumCount) {
          eventBus.emit('apps:seat-booking:identify_dominant_genre', {
            genre: payload.genre,
            count: maximumCount,
          })
        }
        eventBus.emit('apps:seat-booking:set_genre_filter', { genre: payload.genre })
      }
      if (payload.format && payload.format !== oldFilters.format) {
        eventBus.emit('apps:seat-booking:set_format_filter', { format: payload.format })
      }
    },
    applySessionData (payload = {}) {
      this.sessionMeta = clone(payload.sessionMeta || this.sessionMeta)
      this.shows = Array.isArray(payload.shows) ? payload.shows.map(item => clone(item)) : []
      this.notices = Array.isArray(payload.notices) ? payload.notices.map(item => clone(item)) : []
      this.orders = Array.isArray(payload.orders) ? payload.orders.map(item => clone(item)) : []
      this.snackOptions = Array.isArray(payload.snackOptions) ? payload.snackOptions.map(item => clone(item)) : []
      this.bundleOptions = Array.isArray(payload.bundleOptions) ? payload.bundleOptions.map(item => clone(item)) : []
      updateTotals(this)
    },
    async bootstrapIndex () {
      this.loading = true
      this.error = ''
      try {
        const payload = await fetchSeatBookingSession()
        this.applySessionData(payload)
        this.setCurrentPane('home')
        eventBus.emit('apps:seat-booking:view_show_details', { target: 'show_details' })
        if (this.activityFeed.length === 0 && this.sessionMeta.deskNote) {
          pushActivity(this, this.sessionMeta.deskNote, 'info')
        }
        return payload
      } catch (error) {
        this.error = error?.message || 'Failed to load business day'
        throw error
      } finally {
        this.loading = false
      }
    },
    async startSession ({ force = false } = {}) {
      if (this.sessionActive && !force && this.shows.length > 0) {
        return this.shows
      }
      stopHoldTimer(this, true)
      Object.assign(this, createBaseState())
      resetSeatBookingMockSession()
      this.sessionActive = true
      await this.bootstrapIndex()
      recordHistory(this, {
        reason: 'session-start',
        title: 'Cinema business day started',
        detail: `${this.sessionMeta.venueLabel} · ${this.sessionMeta.businessLabel}`,
        pane: 'home',
        route: '/apps/seat-booking',
      })
      return this.shows
    },
    endSession () {
      this.sessionActive = false
      stopHoldTimer(this, true)
    },
    async rebuildBusinessDay () {
      await this.startSession({ force: true })
      pushActivity(this, `${this.sessionMeta.businessLabel} rebuilt. Movies, showtimes, and remaining seats refreshed.`, 'success')
      this.lastActionText = 'Random business day rebuilt'
    },
    async refreshSessionCollections () {
      const payload = await fetchSeatBookingSession()
      const preserved = {
        selectedDateKey: this.selectedDateKey,
        selectedShowId: this.selectedShowId,
        selectedShowtimeId: this.selectedShowtimeId,
        selectedOrderId: this.selectedOrderId,
      }
      this.applySessionData(payload)
      this.selectedDateKey = preserved.selectedDateKey || this.sessionMeta.dateOptions?.[0]?.key || ''
      this.selectedShowId = preserved.selectedShowId || this.sessionMeta.featuredShowId || this.shows[0]?.id || ''
      this.selectedShowtimeId = preserved.selectedShowtimeId || ''
      this.selectedOrderId = preserved.selectedOrderId || this.order?.orderId || ''
      return payload
    },
    async loadShowById (showId = '') {
      if (!showId) {
        return null
      }
      const exists = this.shows.find(item => item.id === showId)
      if (exists) {
        return exists
      }
      const detail = await fetchShowDetail(showId)
      if (detail) {
        this.shows = [...this.shows, detail]
      }
      return detail
    },
    async selectShow (showId = '') {
      if (!showId) {
        return null
      }
      if (!this.sessionActive || this.shows.length === 0) {
        await this.startSession()
      }
      const show = this.shows.find(item => item.id === showId) || await this.loadShowById(showId)
      if (!show) {
        return null
      }
      this.selectedShowId = showId
      this.selectedDateKey = this.selectedDateKey || show.showtimes?.[0]?.dateKey || this.sessionMeta.dateOptions?.[0]?.key || ''
      clearDraft(this, { keepShow: true })
      this.selectedShowId = showId
      this.setCurrentPane('show')
      this.lastActionText = `Switched to "${show.title}"`
      eventBus.emit('apps:seat-booking:select_show', { showId })
      eventBus.emit('apps:seat-booking:view_show_details', {
        showId,
        title: show.title,
        genre: show.genre,
        showtimeCount: show.showtimes?.length || 0,
      })
      return show
    },
    setDate (dateKey = '') {
      if (!dateKey || this.selectedDateKey === dateKey) {
        return
      }
      this.selectedDateKey = dateKey
      clearDraft(this, { keepShow: true })
      this.setCurrentPane('show')
      this.lastActionText = `Switched viewing date to ${currentDateLabel(this)}`
      eventBus.emit('apps:seat-booking:select_date', { dateKey })
    },
    async loadSeatMap (showtimeId = '') {
      if (!showtimeId) {
        return null
      }
      this.loading = true
      this.error = ''
      try {
        const map = await fetchSeatMap(showtimeId)
        this.seatMap = map
        eventBus.emit('apps:seat-booking:load_seat_map', { showtimeId })
        return map
      } catch (error) {
        this.error = error?.message || 'Failed to load seats'
        return null
      } finally {
        this.loading = false
      }
    },
    async selectShowtime (showtimeId = '') {
      if (!showtimeId) {
        return null
      }
      this.selectedShowtimeId = showtimeId
      this.selectedSeats = []
      this.snacks = []
      this.selectedBundleId = ''
      this.coupon = ''
      this.couponValid = null
      this.order = null
      this.selectedOrderId = ''
      this.lastTransferCode = ''
      stopHoldTimer(this, true)
      const showtime = this.selectedShowtime
      eventBus.emit('apps:seat-booking:select_showtime', {
        showtimeId,
        format: showtime?.format,
        time: showtime?.time,
        dateKey: showtime?.dateKey,
      })
      await this.loadSeatMap(showtimeId)
      this.setCurrentPane('show')
      updateTotals(this)
      saveDraftToStorage(this)
      const label = showtime ? `${showtime.dateLabel} ${showtime.time} ${showtime.format}` : 'Unknown showtime'
      this.lastActionText = `Loaded ${label}`
      pushActivity(this, `Opened seat selection for ${label}.`, 'info')
      recordHistory(this, {
        reason: 'showtime-selected',
        title: 'Showtime loaded',
        detail: label,
        pane: 'show',
      })
      return showtime
    },
    toggleSeat (seat = null) {
      if (!seat || seat.status !== 'available') {
        return
      }
      const exists = this.selectedSeats.find(item => item.id === seat.id)
      if (exists) {
        this.selectedSeats = this.selectedSeats.filter(item => item.id !== seat.id)
        eventBus.emit('apps:seat-booking:toggle_seat', {
          seatId: seat.id,
          type: seat.type,
          selected: false,
          selectedCount: this.selectedSeats.length,
        })
      } else {
        if (this.selectedSeats.length >= 6) {
          return
        }
        this.selectedSeats = [...this.selectedSeats, clone(seat)]
        eventBus.emit('apps:seat-booking:toggle_seat', {
          seatId: seat.id,
          type: seat.type,
          selected: true,
          selectedCount: this.selectedSeats.length,
        })
      }
      this.order = null
      this.selectedOrderId = ''
      updateTotals(this)
      // Emit select_seats when seats are selected
      if (this.selectedSeats.length > 0) {
        eventBus.emit('apps:seat-booking:select_seats', {
          seats: this.selectedSeats.map(s => s.id),
          count: this.selectedSeats.length,
          total: this.totals.seatTotal,
        })
        if (this.selectedSeats.length === 3 && this.selectedSeats.every(item => item.zone === this.seatPreference)) {
          eventBus.emit('apps:seat-booking:select_zone_seats', {
            zone: this.seatPreference,
            seatIds: this.selectedSeats.map(item => item.id),
            count: this.selectedSeats.length,
          })
        }
      }
      if (this.selectedSeats.length > 0) {
        saveDraftToStorage(this)
        startHoldTimer(this)
      } else {
        stopHoldTimer(this, true)
      }
      this.lastActionText = this.selectedSeats.length > 0
        ? `Selected ${this.selectedSeats.length} seats`
        : 'Cleared current seat selection'
    },
    recommendSeats (target = 2) {
      if (!this.seatMap?.seats?.length) {
        return []
      }
      const preferredZones = this.seatPreference === 'Rear'
        ? ['Rear', 'Center', 'Front']
        : (this.seatPreference === 'Aisle'
            ? ['Center', 'Rear', 'Front']
            : ['Center', 'Rear', 'Front'])
      const seats = [...this.seatMap.seats]
        .filter(item => item.status === 'available')
        .sort((a, b) => {
          const zoneA = preferredZones.indexOf(a.zone)
          const zoneB = preferredZones.indexOf(b.zone)
          if (zoneA !== zoneB) {
            return zoneA - zoneB
          }
          return (a.row - b.row) || (a.col - b.col)
        })
      eventBus.emit('apps:seat-booking:apply_different_coupon_and_submit', { action: 'apply_different_coupon_and_submit' })
      let picked = []
      for (let index = 0; index < seats.length; index += 1) {
        const start = seats[index]
        const chain = [start]
        for (let cursor = index + 1; cursor < seats.length; cursor += 1) {
          const next = seats[cursor]
          const prev = chain.at(-1)
          if (next.row !== start.row || next.zone !== start.zone) {
            break
          }
          if (next.col === prev.col + 1) {
            chain.push(next)
          }
          if (chain.length >= target) {
            picked = chain.slice(0, target)
            break
          }
        }
        if (picked.length > 0) {
          break
        }
      }
      if (picked.length === 0) {
        picked = seats.slice(0, target)
      }
      if (picked.length === 0) {
        return []
      }
      this.selectedSeats = picked.map(item => clone(item))
      updateTotals(this)
      startHoldTimer(this)
      const zones = [...new Set(picked.map(item => item.zone))].join(' / ')
      const detail = `${picked.map(item => item.label).join(', ')} · ${zones}`
      this.lastActionText = `Recommended ${picked.length} adjacent seats`
      pushActivity(this, `Adjacent seat recommendation generated: ${detail}`, 'success')
      eventBus.emit('apps:seat-booking:recommend_seats', {
        seatIds: picked.map(item => item.id),
        seatCount: picked.length,
      })
      recordHistory(this, {
        reason: 'recommend-seats',
        title: 'Adjacent seat recommendation generated',
        detail,
        pane: 'show',
      })
      return picked
    },
    addSnack (snackId = '') {
      const snack = this.snackOptions.find(item => item.id === snackId)
      if (!snack) {
        return
      }
      const found = this.snacks.find(item => item.id === snackId)
      if (found) {
        found.qty += 1
      } else {
        this.snacks.push({ ...clone(snack), qty: 1 })
      }
      updateTotals(this)
      saveDraftToStorage(this)
      this.order = null
      this.selectedOrderId = ''
      eventBus.emit('apps:seat-booking:add_snack', {
        snackId,
        name: snack.name,
        qty: this.snacks.find(item => item.id === snackId)?.qty || 1,
      })
      this.lastActionText = `Added ${snack.name}`
      eventBus.emit('apps:seat-booking:add_snacks', { action: 'add_snacks' })
    },
    removeSnack (snackId = '') {
      const found = this.snacks.find(item => item.id === snackId)
      if (!found) {
        return
      }
      found.qty -= 1
      if (found.qty <= 0) {
        this.snacks = this.snacks.filter(item => item.id !== snackId)
      }
      updateTotals(this)
      saveDraftToStorage(this)
      this.order = null
      this.selectedOrderId = ''
    },
    selectBundle (bundleId = '') {
      this.selectedBundleId = this.selectedBundleId === bundleId ? '' : bundleId
      updateTotals(this)
      saveDraftToStorage(this)
      this.order = null
      this.selectedOrderId = ''
      const bundle = this.selectedBundle
      eventBus.emit('apps:seat-booking:select_bundle', {
        bundleId: this.selectedBundleId,
        fee: bundle?.fee || 0,
        discount: bundle?.discount || 0,
      })
      // Emit select_best_bundle when a bundle is selected
      if (bundle) {
        eventBus.emit('apps:seat-booking:select_best_bundle', {
          bundleId: this.selectedBundleId,
          name: bundle.name,
          fee: bundle.fee,
          discount: bundle.discount,
        })
      }
      this.lastActionText = bundle ? `Selected ${bundle.name}` : 'Cancelled bundle selection'
      if (bundle) {
        pushActivity(this, `${bundle.name} selected. Order total updated.`, 'info')
        recordHistory(this, {
          reason: 'bundle-selected',
          title: 'Bundle changed',
          detail: `${bundle.name} · Fee ¥${bundle.fee}`,
          pane: this.currentPane,
        })
      }
    },
    applyCoupon (code = '') {
      const value = String(code || '').trim().toUpperCase()
      this.coupon = value
      const valid = value === 'MOVIE10' || value === 'VIP20'
      this.couponValid = value ? valid : null
      updateTotals(this)
      saveDraftToStorage(this)
      this.order = null
      this.selectedOrderId = ''
      eventBus.emit('apps:seat-booking:apply_coupon', {
        code: value,
        valid,
      })
      // Emit verify_total after totals are updated
      eventBus.emit('apps:seat-booking:verify_total', {
        seatTotal: this.totals.seatTotal,
        snackTotal: this.totals.snackTotal,
        bundleFee: this.totals.bundleFee,
        discount: this.totals.discount,
        total: this.totals.total,
      })
      if (value) {
        this.lastActionText = valid ? `Coupon ${value} applied` : `Coupon ${value} invalid`
        if (valid) {
          pushActivity(this, `Coupon ${value} applied. Order total recalculated.`, 'success')
          recordHistory(this, {
            reason: 'coupon-applied',
            title: 'Coupon applied',
            detail: `${value} · Current total ¥${this.totals.total}`,
            pane: this.currentPane,
          })
        }
      }
      eventBus.emit('apps:seat-booking:apply_coupon_and_view_breakdown', { target: 'apply_coupon_and_breakdown', action: 'apply_coupon_and_view_breakdown' })
    },
    viewPriceBreakdown () {
      this.priceBreakdownViewed += 1
      eventBus.emit('apps:seat-booking:view_price_breakdown', {
        count: this.priceBreakdownViewed,
      })
    },
    viewPriceCalendar () {
      this.priceCalendarViewed += 1
      eventBus.emit('apps:seat-booking:view_price_calendar', {
        count: this.priceCalendarViewed,
        dateKey: this.selectedDateKey,
      })
    },
    setSeatPreference (preference = 'Center') {
      this.seatPreference = preference || 'Center'
      const zoneCounts = new Map()
      for (const seat of this.seatMap?.seats || []) {
        if (seat.status !== 'available') continue
        zoneCounts.set(seat.zone, (zoneCounts.get(seat.zone) || 0) + 1)
      }
      const maximumCount = Math.max(0, ...zoneCounts.values())
      if (zoneCounts.get(this.seatPreference) === maximumCount && maximumCount > 0) {
        eventBus.emit('apps:seat-booking:identify_dominant_zone', {
          zone: this.seatPreference,
          availableCount: maximumCount,
        })
      }
      eventBus.emit('apps:seat-booking:set_seat_preference', {
        preference: this.seatPreference,
      })
    },
    compareBundles () {
      this.bundleCompareCount += 1
      eventBus.emit('apps:seat-booking:compare_bundles', {
        count: this.bundleCompareCount,
      })
      eventBus.emit('apps:seat-booking:compare_prices_and_confirm', { action: 'compare_prices_and_confirm' })
      eventBus.emit('apps:seat-booking:compare_order_prices', { action: 'compare_order_prices' })
    },
    confirmPriceChange () {
      this.priceChangeConfirmCount += 1
      eventBus.emit('apps:seat-booking:confirm_price_change', {
        total: this.totals.total,
        count: this.priceChangeConfirmCount,
      })
    },
    copyOrderId (orderId = '') {
      const id = orderId || this.order?.orderId || ''
      if (!id) {
        return false
      }
      this.orderIdCopyCount += 1
      eventBus.emit('apps:seat-booking:copy_order_id', {
        orderId: id,
        count: this.orderIdCopyCount,
      })
      return true
    },
    joinHoldWaitlist () {
      if (!this.selectedShowtimeId) {
        return false
      }
      this.waitlistJoinCount += 1
      eventBus.emit('apps:seat-booking:join_hold_waitlist', {
        showtimeId: this.selectedShowtimeId,
        count: this.waitlistJoinCount,
      })
      pushActivity(this, 'Joined seat hold waitlist. You will be notified of remaining seat changes.', 'warn')
      return true
    },
    viewPriceAlert () {
      this.priceAlertViewCount += 1
      eventBus.emit('apps:seat-booking:view_price_alert', {
        showId: this.selectedShowId,
        showtimeId: this.selectedShowtimeId,
        total: this.totals.total,
        count: this.priceAlertViewCount,
      })
      return this.priceAlertViewCount
    },
    splitWalletPayment (parts = 2) {
      const amount = Number(this.totals.total || 0)
      if (amount <= 0) {
        return null
      }
      const count = Math.max(2, Math.min(4, Number(parts) || 2))
      const per = Number((amount / count).toFixed(2))
      this.splitPaymentCount += 1
      eventBus.emit('apps:seat-booking:split_wallet_payment', {
        total: amount,
        parts: count,
        per,
        count: this.splitPaymentCount,
      })
      return { total: amount, parts: count, per }
    },
    generateTransferCode (orderId = '') {
      const id = orderId || this.order?.orderId || ''
      if (!id) {
        return ''
      }
      this.transferCodeCount += 1
      this.lastTransferCode = `TR-${String(id).slice(-6).toUpperCase()}-${String(Date.now()).slice(-4)}`
      eventBus.emit('apps:seat-booking:generate_transfer_code', {
        orderId: id,
        code: this.lastTransferCode,
        count: this.transferCodeCount,
      })
      return this.lastTransferCode
    },
    watchShow (showId = '') {
      const id = showId || this.selectedShowId
      if (!id) {
        return false
      }
      this.watchShowCount += 1
      eventBus.emit('apps:seat-booking:watch_show', {
        showId: id,
        count: this.watchShowCount,
      })
      return true
    },
    rebookOrder (orderId = '') {
      const id = orderId || this.order?.orderId || ''
      if (!id) {
        return false
      }
      this.rebookCount += 1
      eventBus.emit('apps:seat-booking:rebook_order', {
        orderId: id,
        count: this.rebookCount,
      })
      return true
    },
    viewRefundPolicy () {
      this.policyViewedCount += 1
      eventBus.emit('apps:seat-booking:view_refund_policy', {
        count: this.policyViewedCount,
      })
    },
    saveCheckpoint (pane = '', route = '') {
      const entry = recordHistory(this, {
        reason: 'manual-checkpoint',
        title: 'Ticket status recorded',
        detail: `${this.selectedShow?.title || this.sessionMeta.venueLabel} · Current total ¥${this.totals.total}`,
        pane: pane || this.currentPane,
        route: route || routeForStore(this, pane || this.currentPane),
      })
      this.lastActionText = 'Current ticket status recorded. You can continue to verify seats, packages, and ticket changes.'
      pushActivity(this, 'Current ticket status archived. You can continue to verify seats, packages, and ticketing flow.', 'success')
      return entry
    },
    restoreAction (snapshotId = '') {
      const entry = this.actionHistory.find(item => item.id === snapshotId) || this.actionHistory[0]
      if (!entry) {
        return routeForStore(this, 'home')
      }
      stopHoldTimer(this, true)
      restoreSnapshot(this, entry.state)
      this.restoredCount += 1
      this.lastActionText = `Restored to: ${entry.title}`
      pushActivity(this, `Restored to archive from ${entry.createdAt}: ${entry.title}`, 'success')
      if (this.selectedSeats.length > 0 && this.holdRemainingSec > 0 && !this.order) {
        startHoldTimer(this)
      }
      eventBus.emit('apps:seat-booking:restore_action', {
        snapshotId: entry.id,
        pane: entry.pane,
      })
      return entry.route || routeForStore(this, entry.pane)
    },
    restoreLatestAction () {
      return this.restoreAction(this.actionHistory[0]?.id || '')
    },
    restoreDraft () {
      const draft = loadDraftFromStorage()
      if (!draft) {
        return false
      }
      // Only restore if we have a valid draft with show and showtime selected
      if (!draft.selectedShowId || !draft.selectedShowtimeId) {
        return false
      }
      this.selectedShowId = String(draft.selectedShowId || '')
      this.selectedDateKey = String(draft.selectedDateKey || '')
      this.selectedShowtimeId = String(draft.selectedShowtimeId || '')
      this.selectedSeats = Array.isArray(draft.selectedSeats) ? draft.selectedSeats.map(item => clone(item)) : []
      this.snacks = Array.isArray(draft.snacks) ? draft.snacks.map(item => clone(item)) : []
      this.selectedBundleId = String(draft.selectedBundleId || '')
      this.coupon = String(draft.coupon || '')
      this.totals = clone(draft.totals || defaultTotals())
      this.restoredCount += 1
      pushActivity(this, 'Seat selection draft restored from local cache.', 'info')
      return true
    },
    goCheckout () {
      this.setCurrentPane('checkout')
      saveDraftToStorage(this)
      eventBus.emit('apps:seat-booking:go_checkout', {
        seatCount: this.selectedSeats.length,
        holdRemainingSec: this.holdRemainingSec,
      })
    },
    async submitOrder () {
      if (submitOrderTimer) {
        return this.order
      }
      submitOrderTimer = setTimeout(() => {
        submitOrderTimer = null
      }, 1000)
      if (this.orderSubmitting || this.order || !this.canSubmitPayment) {
        return this.order
      }
      this.orderSubmitting = true
      try {
        const payload = {
          showId: this.selectedShowId,
          showtimeId: this.selectedShowtimeId,
          seats: this.selectedSeats,
          snacks: this.snacks,
          bundleId: this.selectedBundleId,
          coupon: this.coupon,
          totals: this.totals,
        }
        const result = await createOrder(payload)
        this.order = result
        this.selectedOrderId = result.orderId
        this.setCurrentPane('order')
        stopHoldTimer(this, false)
        await this.refreshSessionCollections()
        this.order = clone(result)
        const refreshedMap = await fetchSeatMap(this.selectedShowtimeId)
        this.seatMap = refreshedMap
        this.lastActionText = `Order ${result.orderNo} ticketed`
        pushActivity(this, `${result.showTitle} ticketed. Homepage order dashboard and notification panel updated.`, 'success')
        eventBus.emit('apps:seat-booking:confirm_order', {
          orderId: result.orderId,
          seatCount: this.selectedSeats.length,
          total: this.totals.total,
        })
        recordHistory(this, {
          reason: 'order-confirmed',
          title: 'Order ticketed',
          detail: `${result.orderNo} · ${result.seatText} · ¥${result.totals.total}`,
          pane: 'order',
          route: `/apps/seat-booking/order/${result.orderId}`,
        })
        return result
      } catch (error) {
        this.error = error?.message || 'Ticketing failed'
        return null
      } finally {
        this.orderSubmitting = false
      }
    },
    async loadOrderDetail (orderId = '') {
      if (!orderId) {
        return null
      }
      const existing = this.orders.find(item => item.orderId === orderId)
      const detail = existing || await fetchOrderDetail(orderId)
      if (!detail) {
        return null
      }
      this.order = clone(detail)
      this.selectedOrderId = detail.orderId
      this.selectedShowId = detail.showId || this.selectedShowId
      this.selectedDateKey = detail.dateKey || this.selectedDateKey
      this.selectedShowtimeId = detail.showtimeId || this.selectedShowtimeId
      this.setCurrentPane('order')
      return detail
    },
    viewOrder (orderId = '') {
      if (!orderId) {
        return
      }
      this.selectedOrderId = orderId
      this.setCurrentPane('order')
      eventBus.emit('apps:seat-booking:view_order', { orderId })
      eventBus.emit('apps:seat-booking:view_breakdown_and_submit', { target: 'breakdown_and_submit', action: 'view_breakdown_and_submit' })
    },
    navigateToHistory () {
      this.setCurrentPane('history')
      eventBus.emit('apps:seat-booking:navigate_to_history', { target: 'history' })
    },
    readOrderData () {
      eventBus.emit('apps:seat-booking:read_order_data', {})
    },
    recommendConsecutiveSeats () {
      eventBus.emit('apps:seat-booking:recommend_consecutive_seats', {})
    },
    markLoadSeatMap () {
      eventBus.emit('apps:seat-booking:load_seat_map', {})
    },
    initiateRebook () {
      eventBus.emit('apps:seat-booking:initiate_rebook', {})
    },
    recommendRearSeats () {
      eventBus.emit('apps:seat-booking:recommend_rear_seats', {})
    },
    analyzeShowCapacities () {
      eventBus.emit('apps:seat-booking:analyze_show_capacities', {})
    },
    bookHighestCapacityShow () {
      eventBus.emit('apps:seat-booking:book_highest_capacity_show', {})
    },
    joinWaitlist () {
      eventBus.emit('apps:seat-booking:join_waitlist', {})
    },
    bookLowestCapacityShow () {
      eventBus.emit('apps:seat-booking:book_lowest_capacity_show', {})
    },
    reviewHistoryAndReport () {
      eventBus.emit('apps:seat-booking:review_history_and_report', {})
    },
    // ===== Report-only actions for hard tasks =====
    identifyDominantGenre () {
      eventBus.emit('apps:seat-booking:identify_dominant_genre', {})
    },
    identifyDominantZone () {
      eventBus.emit('apps:seat-booking:identify_dominant_zone', {})
    },
    selectZoneSeats () {
      eventBus.emit('apps:seat-booking:select_zone_seats', {})
    },
    identifyCheapestShowtime () {
      eventBus.emit('apps:seat-booking:identify_cheapest_showtime', {})
    },
    selectCheapestShowtimeAndDate () {
      eventBus.emit('apps:seat-booking:select_cheapest_showtime_and_date', {})
    },
    selectSeatAndReportPrice () {
      eventBus.emit('apps:seat-booking:select_seat_and_report_price', {})
    },
    selectShowWithMostShowtimes () {
      eventBus.emit('apps:seat-booking:select_show_with_most_showtimes', {})
    },
    selectDateWithMostShowtimes () {
      eventBus.emit('apps:seat-booking:select_date_with_most_showtimes', {})
    },
    selectShowtimeWithMostSeats () {
      eventBus.emit('apps:seat-booking:select_showtime_with_most_seats', {})
    },
    selectOptimalBundleAndCoupon () {
      eventBus.emit('apps:seat-booking:select_optimal_bundle_and_coupon', {})
    },
    verifyOrderAndSeatStatus () {
      eventBus.emit('apps:seat-booking:verify_order_and_seat_status', {})
    },
    createInitialOrder () {
      eventBus.emit('apps:seat-booking:create_initial_order', {})
    },
    changePreferenceAndShowtime () {
      eventBus.emit('apps:seat-booking:change_preference_and_showtime', {})
    },
    splitPayment () {
      eventBus.emit('apps:seat-booking:split_payment', {})
    },
    submitBothOrders () {
      eventBus.emit('apps:seat-booking:submit_both_orders', {})
    },
    // ===== Parameterless wrapper actions (auto-pick best option) =====
    selectFirstShow () {
      const show = this.filteredShows[0]
      if (show) return this.selectShow(show.id)
      return null
    },
    selectFirstShowtime () {
      const show = this.selectedShow || this.filteredShows[0]
      if (!show) return null
      const showtime = (show.showtimes || []).find(st => st.dateKey === this.selectedDateKey) || show.showtimes?.[0]
      if (showtime) {
        if (this.selectedDateKey !== showtime.dateKey) {
          this.setDate(showtime.dateKey)
        }
        return this.selectShowtime(showtime.id)
      }
      return null
    },
    selectCheapestShowtimeAllDates () {
      const show = this.selectedShow || this.filteredShows[0]
      if (!show || !show.showtimes || show.showtimes.length === 0) return null
      const cheapest = show.showtimes.reduce((min, st) => {
        return (!min || Number(st.basePrice) < Number(min.basePrice)) ? st : min
      }, null)
      if (cheapest) {
        if (this.selectedDateKey !== cheapest.dateKey) {
          this.setDate(cheapest.dateKey)
        }
        return this.selectShowtime(cheapest.id)
      }
      return null
    },
    recommendSeats2 () {
      return this.recommendSeats(2)
    },
    recommendSeats3 () {
      return this.recommendSeats(3)
    },
    addFirstSnack () {
      const snack = this.snackOptions[0]
      if (snack) this.addSnack(snack.id)
    },
    addSecondSnack () {
      const snack = this.snackOptions[1]
      if (snack) this.addSnack(snack.id)
    },
    selectBestBundle () {
      const bundles = this.bundleOptions || []
      if (bundles.length === 0) return
      const best = bundles.reduce((best, b) => {
        const netBenefit = Number(b.discount || 0) - Number(b.fee || 0)
        const bestNet = Number(best?.discount || 0) - Number(best?.fee || 0)
        return netBenefit > bestNet ? b : best
      }, bundles[0])
      this.selectBundle(best.id)
    },
    selectFirstBundle () {
      const bundle = this.bundleOptions[0]
      if (bundle) this.selectBundle(bundle.id)
    },
    applyCouponMovie10 () {
      this.applyCoupon('MOVIE10')
    },
    applyCouponVip20 () {
      this.applyCoupon('VIP20')
    },
    splitWalletPayment2 () {
      return this.splitWalletPayment(2)
    },
    splitWalletPayment3 () {
      return this.splitWalletPayment(3)
    },
    viewFirstOrder () {
      const order = this.orders[0]
      if (order) this.viewOrder(order.orderId)
    },
    toggleFirstAvailableSeat () {
      const seat = this.seatMap?.seats?.find(s => s.status === 'available')
      if (seat) this.toggleSeat(seat)
    },
    setSeatPreferenceCenter () {
      this.setSeatPreference('Center')
    },
    setSeatPreferenceRear () {
      this.setSeatPreference('Rear')
    },
    setGenreFilterFirst () {
      const genre = this.shows[0]?.genre
      if (genre) this.setFilter({ genre })
    },
    selectFirstDate () {
      const dateKey = this.sessionMeta.dateOptions?.[0]?.key
      if (dateKey) this.setDate(dateKey)
    },
    resetDemo () {
      return this.startSession({ force: true })
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'seat-booking') {
    return
  }
  const store = useSeatBookingStore()
  eventBus.emit('task:collected', {
    app: 'seat-booking',
    state: store.collectState,
  })
})
