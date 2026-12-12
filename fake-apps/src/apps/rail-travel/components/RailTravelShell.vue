<template>
  <section class="rail-app" :class="{ dark: store.darkMode }" :style="pageVars">
    <header class="station-board">
      <div class="board-copy">
        <p class="kicker">CURRENT FOCUS</p>
        <h1>{{ focusHeadline }}</h1>
        <p class="subtitle">{{ focusMessage }}</p>
      </div>

      <div class="board-nav">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          :aria-label="tab.ariaLabel || `${tab.label} ${tab.hint}`"
          class="nav-chip"
          :class="{ active: activePane === tab.id }"
          type="button"
          @click="navigateToPane(tab.id)"
        >
          <strong>{{ tab.label }}</strong>
          <span>{{ tab.hint }}</span>
        </button>
      </div>

      <aside class="session-panel">
        <span>Current Trip</span>
        <strong data-testid="rail-session-tag">{{ store.query.from }} → {{ store.query.to }}</strong>
        <p>{{ store.query.date }}</p>
        <p class="next-action">Current Focus: {{ focusHeadline }}</p>
      </aside>
    </header>

    <section class="journey-focus-banner">
      <div class="focus-copy">
        <p class="subtitle">Current Focus</p>
        <h2>{{ focusHeadline }}</h2>
        <p>{{ focusMessage }}</p>
      </div>
      <div class="focus-metrics">
        <article>
          <span>Total Orders</span>
          <strong data-testid="rail-home-order-total">{{ store.orderStats.total }}</strong>
        </article>
        <article>
          <span>Waitlist Progress</span>
          <strong>{{ store.waitlistDeck.length }}</strong>
        </article>
        <article>
          <span>Notifications</span>
          <strong data-testid="rail-notification-count">{{ store.notificationCount }}</strong>
        </article>
      </div>
      <div class="focus-actions">
        <button class="ghost light" type="button" @click="refreshHotRouteDeck">More Hot Routes</button>
        <button class="ghost light" type="button" @click="navigateToPane('search')">Start Comparing</button>
        <button class="ghost light" type="button" @click="store.clearAllData">Reset</button>
      </div>
    </section>

    <main class="content-shell">
      <section v-if="activePane === 'home'" class="pane-grid home-grid" data-testid="rail-home-shell">
        <article class="ticket-panel main-panel decision-panel">
          <div class="panel-head">
            <div>
              <p class="section-label">JOURNEY PLANNER</p>
              <h2>Decision Funnel</h2>
            </div>
            <span>{{ store.query.date }} · {{ store.query.from }} → {{ store.query.to }}</span>
          </div>

          <div class="intent-summary">
            <div>
              <strong>Current Task</strong>
              <p>{{ focusHeadline }}</p>
            </div>
            <div>
              <strong>Trip Description</strong>
              <p>{{ focusMessage }}</p>
            </div>
            <div>
              <strong>Passengers</strong>
              <p>{{ store.selectedPassengerCount || 0 }} persons · {{ store.passengers.length }} available</p>
            </div>
          </div>

          <div class="query-grid">
            <label>
              From
              <select v-model="queryDraft.from">
                <option v-for="station in store.stationOptions" :key="station" :value="station">{{ station }}</option>
              </select>
            </label>
            <label>
              To
              <select v-model="queryDraft.to">
                <option v-for="station in store.stationOptions" :key="station" :value="station">{{ station }}</option>
              </select>
            </label>
            <label>
              Departure Date
              <input v-model="queryDraft.date" :max="maxDate" :min="minDate" type="date">
            </label>
            <div class="query-actions">
              <button class="ghost" type="button" @click="swapRoute">Swap</button>
              <button data-testid="rail-query-btn" type="button" @click="runQuery">Search Trains</button>
            </div>
          </div>

          <div class="decision-head">
            <div>
              <p class="section-label">RECOMMENDATIONS</p>
              <h3>Decide based on departure preference, waitlist and refund rules</h3>
            </div>
            <button class="ghost inline" type="button" @click="refreshHotRouteDeck">Refresh Options</button>
          </div>

          <div class="train-list decision-list">
            <button
              v-for="train in comparisonTrains"
              :key="train.id"
              class="train-card decision-card"
              :class="{ active: train.id === store.selectedTrainId }"
              type="button"
              @click="store.selectTrain(train.id)"
            >
              <div>
                <span>{{ train.recommendation }}</span>
                <strong>{{ train.no }}</strong>
                <p>{{ train.from }} → {{ train.to }}</p>
              </div>
              <div>
                <span>Time</span>
                <strong>{{ train.departTime }} - {{ train.arriveTime }}</strong>
                <p>{{ train.durationText }} · {{ train.distanceKm }} km</p>
              </div>
              <div>
                <span>Price</span>
                <strong>{{ train.minPriceText }}</strong>
                <p>{{ train.punctuality }}</p>
              </div>
            </button>
          </div>

          <div class="seat-grid">
            <button
              v-for="seat in selectedTrain?.seats || []"
              :key="seat.label"
              class="seat-card"
              :class="seatClass(seat)"
              :disabled="seat.remaining <= 0"
              type="button"
              @click="pickSeat(seat.label)"
            >
              <strong>{{ seat.label }}</strong>
              <small>{{ seat.priceText }}</small>
              <span>{{ seat.remaining > 0 ? `Available ${seat.remaining}` : 'Sold out' }}</span>
            </button>
          </div>

          <div class="passenger-row">
            <label v-for="item in store.passengers" :key="item.id" class="passenger-chip">
              <input :checked="store.selectedPassengerIds.includes(item.id)" type="checkbox" @change="store.togglePassenger(item.id)">
              <span>{{ item.name }} · {{ item.preference }}</span>
            </label>
          </div>

          <div class="submit-bar rail-submit-bar">
            <div>
              <p>Selected {{ store.selectedSeatLabel || 'No seat selected' }} · {{ store.selectedPassengerCount }} persons</p>
              <strong>Total {{ totalPriceText }}</strong>
            </div>
            <button data-testid="rail-create-order-btn" type="button" @click="createPendingOrder">Create Pending Payment Order</button>
          </div>
        </article>

        <article class="ticket-panel side-panel continuity-panel">
          <div class="panel-head">
            <div>
              <p class="section-label">TRIP STATUS</p>
              <h2>Continuity & Risk</h2>
            </div>
            <button class="ghost inline" type="button" @click="navigateToPane('orders')">View Orders</button>
          </div>

          <div class="continuity-summary">
            <strong>Recent Status</strong>
            <p>{{ store.lastActionText }}</p>
            <p class="next-action">Current Focus: {{ focusHeadline }}</p>
          </div>

          <div class="stack-list compact-list">
            <div v-for="item in store.waitlistDeck.slice(0, 2)" :key="item.id" class="stack-card wait-card">
              <span>{{ item.status }} · {{ item.successRate }}</span>
              <strong>{{ item.trainNo }} {{ item.seatLabel }}</strong>
              <p>{{ item.from }} → {{ item.to }} · Queue {{ item.queueNo }}</p>
              <button class="ghost inline" type="button" @click="joinWaitlist(item.id)">Advance Waitlist</button>
            </div>
          </div>

          <div class="stack-list compact-list">
            <div v-for="item in store.notificationDeck.slice(0, 2)" :key="item.id" class="stack-card note-card" :class="item.tone">
              <span>{{ item.time }}</span>
              <strong>{{ item.title }}</strong>
              <p>{{ item.detail }}</p>
            </div>
          </div>

          <div class="risk-callout">
            <strong>Risk Tracking</strong>
            <p>Pending Payment {{ store.pendingPayment ? 'Order ready' : 'None pending' }} · Waitlist {{ store.waitlistDeck.length }} · Canceled {{ store.orderStats.canceled }}</p>
            <div class="risk-meta">
              <span>Countdown {{ store.pendingPaymentRemainText }}</span>
              <span>Total {{ store.pendingPaymentTotalText }}</span>
            </div>
          </div>

          <div class="continuity-actions">
            <button type="button" @click="navigateToPane('service')">View Service Alerts</button>
            <button class="ghost inline" type="button" @click="navigateToPane('checkout')">Checkout Now</button>
          </div>
        </article>
      </section>

      <section v-else-if="activePane === 'search'" class="pane-grid search-grid" data-testid="rail-search-shell">
        <article class="ticket-panel results-panel">
          <div class="panel-head">
            <div>
              <p class="section-label">TRAIN LIST</p>
              <h2>{{ store.query.from }} → {{ store.query.to }}</h2>
            </div>
            <div class="filter-row">
              <label>
                Sort
                <select v-model="sortDraft" @change="store.setSortBy(sortDraft)">
                  <option v-for="item in store.sortOptions" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>
              <label>
                Seat Class
                <select v-model="seatFilterDraft" @change="store.setSeatFilter(seatFilterDraft)">
                  <option v-for="item in store.seatFilterOptions" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>
            </div>
          </div>

          <div class="train-list">
            <button
              v-for="train in trains"
              :key="train.id"
              class="train-card"
              :class="{ active: train.id === store.selectedTrainId }"
              type="button"
              @click="store.selectTrain(train.id)"
            >
              <div>
                <span>{{ train.recommendation }}</span>
                <strong>{{ train.no }}</strong>
                <p>{{ train.from }} → {{ train.to }}</p>
              </div>
              <div>
                <span>{{ train.departTime }} - {{ train.arriveTime }}</span>
                <p>{{ train.durationText }} · {{ train.distanceKm }} km</p>
              </div>
              <div>
                <strong>{{ train.minPriceText }}</strong>
                <p>{{ train.punctuality }}</p>
              </div>
            </button>
          </div>
        </article>

        <article class="ticket-panel detail-panel">
          <div class="panel-head">
            <div>
              <p class="section-label">CURRENT FOCUS TRAIN</p>
              <h2 data-testid="rail-active-train-title">{{ selectedTrain?.no }}</h2>
            </div>
            <button class="ghost" data-testid="rail-quick-select" type="button" @click="quickSelect">Apply Recommended Combo</button>
          </div>
          <div class="summary-strip">
            <div>
              <span>Depart-Arrive</span>
              <strong>{{ selectedTrain?.departTime }} - {{ selectedTrain?.arriveTime }}</strong>
            </div>
            <div>
              <span>Service Note</span>
              <strong>{{ selectedTrain?.serviceNote }}</strong>
            </div>
            <div>
              <span>Available Seats</span>
              <strong data-testid="rail-detail-seat-remaining">{{ selectedSeatRemaining }}</strong>
            </div>
          </div>

          <div class="seat-grid">
            <button
              v-for="seat in selectedTrain?.seats || []"
              :key="seat.label"
              class="seat-card"
              :class="seatClass(seat)"
              :disabled="seat.remaining <= 0"
              type="button"
              @click="pickSeat(seat.label)"
            >
              <strong>{{ seat.label }}</strong>
              <small>{{ seat.priceText }}</small>
              <span>{{ seat.remaining > 0 ? `Available ${seat.remaining}` : 'Sold out' }}</span>
            </button>
          </div>

          <div class="passenger-row">
            <label v-for="item in store.passengers" :key="item.id" class="passenger-chip">
              <input :checked="store.selectedPassengerIds.includes(item.id)" type="checkbox" @change="store.togglePassenger(item.id)">
              <span>{{ item.name }} · {{ item.preference }}</span>
            </label>
          </div>

          <div class="submit-bar rail-submit-bar">
            <div>
              <p>Selected {{ store.selectedSeatLabel || 'No seat selected' }} · {{ store.selectedPassengerCount }} persons</p>
              <strong>Total {{ totalPriceText }}</strong>
            </div>
            <button data-testid="rail-create-order-btn" type="button" @click="createPendingOrder">Create Pending Payment Order</button>
          </div>
        </article>
      </section>

      <section v-else-if="activePane === 'checkout'" class="pane-grid checkout-grid" data-testid="rail-checkout-shell">
        <article class="ticket-panel main-panel">
          <div class="panel-head">
            <div>
              <p class="section-label">PAYMENT</p>
              <h2>Pending Payment Orders</h2>
            </div>
            <span>{{ store.pendingPaymentRemainText }}</span>
          </div>

          <div v-if="store.pendingPayment" class="pending-card" data-testid="rail-payment-panel">
            <div class="pending-facts">
              <div>
                <span>Train</span>
                <strong>{{ store.pendingPayment.trainNo }}</strong>
              </div>
              <div>
                <span>Route</span>
                <strong>{{ store.pendingPayment.from }} → {{ store.pendingPayment.to }}</strong>
              </div>
              <div>
                <span>Seat Class</span>
                <strong>{{ store.pendingPayment.seatLabel }}</strong>
              </div>
              <div>
                <span>Passengers</span>
                <strong>{{ store.pendingPayment.passengers.map(item => item.name).join('、') }}</strong>
              </div>
            </div>
            <div class="submit-bar rail-submit-bar">
              <div>
                <p>Please complete payment before countdown ends</p>
                <strong>{{ store.pendingPaymentTotalText }}</strong>
              </div>
              <div class="button-row">
                <button data-testid="rail-pay-btn" type="button" @click="confirmPay">Pay Now</button>
                <button class="ghost" data-testid="rail-cancel-pay-btn" type="button" @click="cancelPay">Cancel Payment</button>
              </div>
            </div>
          </div>
          <div v-else class="empty-card">No pending payment orders. Select train, seat class and passengers from the train list first, then return to pay.</div>

          <div class="checkout-summary" :class="{ empty: !store.pendingPayment }">
            <h3>Checkout Timeline</h3>
            <ul>
              <li>Payment countdown {{ store.pendingPaymentRemainText }}, seats auto-released after timeout.</li>
              <li>Current pending {{ store.pendingPaymentTotalText }}, can cancel payment anytime and return to train list.</li>
              <li>Track order status, notifications and refund/reschedule records on the Orders page.</li>
            </ul>
          </div>
        </article>

        <article class="ticket-panel side-panel">
          <div class="panel-head">
            <div>
              <p class="section-label">WAITLIST</p>
              <h2>Waitlist Progress</h2>
            </div>
          </div>
          <div class="stack-list compact-list">
            <div v-for="item in store.waitlistDeck" :key="item.id" class="stack-card wait-card">
              <span>{{ item.status }} · {{ item.successRate }}</span>
              <strong>{{ item.trainNo }} {{ item.seatLabel }}</strong>
              <p>{{ item.expireText }}</p>
              <button class="ghost inline" type="button" @click="joinWaitlist(item.id)">Advance Waitlist</button>
            </div>
          </div>
        </article>
      </section>

      <section v-else-if="activePane === 'orders'" class="pane-grid orders-grid" data-testid="rail-orders-shell">
        <article class="ticket-panel orders-panel">
          <div class="panel-head">
            <div>
              <p class="section-label">ORDERS</p>
              <h2>My Orders</h2>
            </div>
            <span data-testid="rail-order-total">{{ store.orderStats.total }}</span>
          </div>

          <div class="status-filter">
            <button
              v-for="status in orderStatusOptions"
              :key="status"
              :class="{ active: orderStatusFilter === status }"
              type="button"
              @click="orderStatusFilter = status"
            >
              {{ status }}
            </button>
          </div>

          <div class="stack-list">
            <div
              v-for="order in filteredOrders"
              :key="order.id"
              class="stack-card order-card"
              :class="{ active: order.id === store.selectedOrderId }"
              @click="store.selectOrder(order.id)"
            >
              <div class="order-head">
                <strong>{{ order.trainNo }} {{ order.from }} → {{ order.to }}</strong>
                <span class="pill" :class="order.status === 'Cancelled' ? 'off' : 'ok'">{{ order.status }}</span>
              </div>
              <p>{{ order.travelDate }} {{ order.departTime }} - {{ order.arriveTime }} · {{ order.seatLabel }}</p>
              <small>Order {{ order.orderNo }} · {{ order.totalPriceText }}</small>
              <div class="button-row">
                <button class="ghost inline" :disabled="order.status !== 'Not Traveled'" type="button" @click.stop="cancelOrder(order.id)">Refund</button>
                <button class="ghost inline" :disabled="order.status !== 'Not Traveled'" type="button" @click.stop="rescheduleOrder(order.id)">Reschedule</button>
              </div>
            </div>
          </div>
        </article>

        <article class="ticket-panel detail-side">
          <div class="panel-head">
            <div>
              <p class="section-label">ORDER DETAILS</p>
              <h2>{{ store.selectedOrder?.orderNo || 'No order selected' }}</h2>
            </div>
          </div>
          <div v-if="store.selectedOrder" class="stack-list compact-list">
            <div class="stack-card">
              <strong>{{ store.selectedOrder.trainNo }} {{ store.selectedOrder.from }} → {{ store.selectedOrder.to }}</strong>
              <p>{{ store.selectedOrder.travelDate }} {{ store.selectedOrder.departTime }} - {{ store.selectedOrder.arriveTime }}</p>
            </div>
            <div class="stack-card">
              <strong>Passengers & Seats</strong>
              <p>{{ store.selectedOrder.passengers.map(item => `${item.name} ${item.seatNo}`).join('、') }}</p>
            </div>
            <div class="stack-card">
              <strong>Order Timeline</strong>
              <p v-for="item in store.selectedOrder.timeline || []" :key="item.id">{{ item.time }} · {{ item.title }}</p>
            </div>
          </div>
          <div v-else class="empty-card">Select an order from the left to see details, timeline and after-sales actions here.</div>
        </article>

        <article class="ticket-panel detail-side">
          <div class="panel-head">
            <div>
              <p class="section-label">NOTIFICATIONS</p>
              <h2>Recent Notifications</h2>
            </div>
          </div>
          <div class="stack-list compact-list">
            <div v-for="item in store.notificationDeck.slice(0, 5)" :key="item.id" class="stack-card note-card" :class="item.tone">
              <span>{{ item.time }}</span>
              <strong>{{ item.title }}</strong>
              <p>{{ item.detail }}</p>
            </div>
          </div>
        </article>
      </section>

      <section v-else-if="activePane === 'passengers'" class="pane-grid passengers-grid" data-testid="rail-passengers-shell">
        <article class="ticket-panel main-panel">
          <div class="panel-head">
            <div>
              <p class="section-label">PASSENGERS</p>
              <h2>Common Passengers</h2>
            </div>
            <span>{{ store.passengers.length }} persons</span>
          </div>
          <div class="stack-list">
            <div v-for="item in store.passengers" :key="item.id" class="stack-card">
              <strong>{{ item.name }} · {{ item.preference }}</strong>
              <p>{{ item.certType }} {{ item.certNo }}</p>
              <small>{{ item.phone }}</small>
              <div class="button-row">
                <button class="ghost inline" type="button" @click="editPassenger(item)">Edit</button>
                <button class="ghost inline" type="button" @click="removePassenger(item.id)">Delete</button>
              </div>
            </div>
          </div>
        </article>

        <article class="ticket-panel side-panel">
          <div class="panel-head">
            <div>
              <p class="section-label">PASSENGER INFO</p>
              <h2>{{ passengerForm.id ? 'Edit Passenger' : 'Add Passenger' }}</h2>
            </div>
          </div>
          <div class="form-grid single-col">
            <label>Name<input v-model.trim="passengerForm.name" type="text"></label>
            <label>ID Type
              <select v-model="passengerForm.certType">
                <option value="ID Card">ID Card</option>
                <option value="Passport">Passport</option>
                <option value="HK/Macau Permit">HK/Macau Permit</option>
              </select>
            </label>
            <label>ID Number<input v-model.trim="passengerForm.certNo" type="text"></label>
            <label>Phone<input v-model.trim="passengerForm.phone" type="text"></label>
            <label>Seat Preference<input v-model.trim="passengerForm.preference" placeholder="Window / Aisle / Lower berth" type="text"></label>
          </div>
          <div class="button-row">
            <button type="button" @click="savePassenger">Save Passenger</button>
            <button class="ghost" type="button" @click="resetPassengerForm">Clear</button>
          </div>
        </article>
      </section>

      <section v-else class="pane-grid history-grid" data-testid="rail-history-shell">
        <article class="ticket-panel main-panel">
          <div class="panel-head">
            <div>
              <p class="section-label">PRE-TRIP REMINDERS</p>
              <h2>Travel Preparation & Reminders</h2>
            </div>
            <div class="panel-head-actions">
              <button class="ghost inline" data-testid="rail-restore-latest" type="button" @click="restoreLatest">Continue Last Step</button>
              <button class="ghost" type="button" @click="navigateToPane('search')">Back to Train List</button>
            </div>
          </div>
          <div v-if="store.notificationDeck.length > 0" class="stack-list">
            <div v-for="item in store.notificationDeck" :key="item.id" class="stack-card history-card">
              <div>
                <span>{{ item.time }}</span>
                <strong>{{ item.title }}</strong>
                <p>{{ item.detail }}</p>
              </div>
              <div class="history-meta">
                <small>{{ store.query.from }} → {{ store.query.to }}</small>
                <small>Notifications {{ store.notificationCount }} · Orders {{ store.orderStats.total }}</small>
              </div>
            </div>
          </div>
          <div v-else class="empty-card">Service reminders will appear here after you perform a query, payment, refund, reschedule or waitlist action.</div>
        </article>

        <article class="ticket-panel side-panel">
          <div class="panel-head">
            <div>
              <p class="section-label">WAITLIST & PREPARATION</p>
              <h2>Current Waitlist Progress</h2>
            </div>
            <span>{{ store.waitlistDeck.length }} items</span>
          </div>
          <div class="stack-list compact-list">
            <div v-for="item in store.waitlistDeck" :key="item.id" class="stack-card">
              <strong>{{ item.trainNo }} {{ item.seatLabel }}</strong>
              <p>{{ item.from }} → {{ item.to }} · {{ item.status }} · Success rate {{ item.successRate }}</p>
              <button class="ghost inline" type="button" @click="joinWaitlist(item.id)">Advance Waitlist</button>
            </div>
            <div class="stack-card">
              <strong>Current Travel Tip</strong>
              <p>{{ store.lastActionText }}</p>
            </div>
          </div>
        </article>
      </section>
    </main>

    <transition name="toast">
      <aside v-if="toastText" class="toast">{{ toastText }}</aside>
    </transition>
  </section>
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useRailTravelStore } from '@/apps/rail-travel/stores/railTravel'

  const store = useRailTravelStore()
  const router = useRouter()
  const props = defineProps({
    initialPane: {
      type: String,
      default: 'home',
    },
  })

  const tabs = [
    { id: 'home', label: 'Home', hint: 'Search', ariaLabel: 'Home' },
    { id: 'search', label: 'Trains', hint: 'Compare', ariaLabel: 'Train List' },
    { id: 'checkout', label: 'Pay', hint: 'Pending' },
    { id: 'orders', label: 'Orders', hint: 'After-sales' },
    { id: 'passengers', label: 'Passengers', hint: 'Common', ariaLabel: 'Passenger' },
    { id: 'service', label: 'Alerts', hint: 'Pre-trip', ariaLabel: 'Service Alerts' },
  ]

  const toastText = ref('')
  const sortDraft = ref('Departure Time')
  const seatFilterDraft = ref('All')
  const orderStatusFilter = ref('All')

  const queryDraft = reactive({ from: '', to: '', date: '' })
  const passengerForm = reactive({ id: '', name: '', certType: 'ID Card', certNo: '', phone: '', preference: 'Window' })
  const panePaths = {
    home: '/apps/rail-travel',
    search: '/apps/rail-travel/search',
    checkout: '/apps/rail-travel/checkout',
    orders: '/apps/rail-travel/orders',
    passengers: '/apps/rail-travel/passengers',
    service: '/apps/rail-travel/service',
  }

  const activePane = computed({
    get: () => store.activePane,
    set: value => store.setActivePane(value),
  })
  const trains = computed(() => store.filteredSortedTrains)
  const selectedTrain = computed(() => store.selectedTrain)
  const totalPriceText = computed(() => moneyText(store.selectedTotalPrice))
  const selectedSeatRemaining = computed(() => store.selectedSeat?.remaining ?? selectedTrain.value?.seats?.[0]?.remaining ?? 0)
  const orderStatusOptions = ['All', 'Not traveled', 'Traveled', 'Canceled']
  const filteredOrders = computed(() => {
    if (orderStatusFilter.value === 'All') return store.orders
    return store.orders.filter(item => item.status === orderStatusFilter.value)
  })
  const pageVars = computed(() => ({ '--rail-accent': store.scenario?.accent || '#ffb347' }))

  const focusHeadline = computed(() => {
    if (store.selectedTrain) {
      return `Focus on ${store.selectedTrain.no} · ${store.selectedTrain.recommendation || 'Recommended'}`
    }
    if (store.query.from && store.query.to) {
      return `${store.query.from} → ${store.query.to} · Journey Planning`
    }
    return 'Plan a new railway journey'
  })

  const focusMessage = computed(() => store.lastActionText || 'After filling departure/destination and date, compare candidate trains immediately.')

  const comparisonTrains = computed(() => trains.value.slice(0, 3))

  const minDate = computed(() => toDateRange(0))
  const maxDate = computed(() => toDateRange(30))

  function moneyText (value = 0) {
    return `¥${Number(value || 0).toFixed(1)}`
  }

  function toDateRange (offset = 0) {
    const date = new Date()
    date.setDate(date.getDate() + offset)
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  function pushToast (text = '') {
    if (!text) return
    toastText.value = text
    clearTimeout(pushToast.timer)
    pushToast.timer = window.setTimeout(() => {
      toastText.value = ''
    }, 1800)
  }

  function normalizePane (pane = 'home') {
    return tabs.some(item => item.id === pane) ? pane : 'home'
  }

  function pathOfPane (pane = 'home') {
    return panePaths[normalizePane(pane)] || panePaths.home
  }

  function navigateToPane (pane = 'home', { skipRoute = false } = {}) {
    const next = normalizePane(pane)
    store.setActivePane(next)
    if (!skipRoute) {
      const targetPath = pathOfPane(next)
      if (router.currentRoute.value.path !== targetPath) {
        router.push(targetPath)
      }
    }
  }

  function syncQueryDraft () {
    queryDraft.from = store.query.from
    queryDraft.to = store.query.to
    queryDraft.date = store.query.date
    sortDraft.value = store.sortBy
    seatFilterDraft.value = store.seatFilter
  }

  function runQuery () {
    store.setQuery({ ...queryDraft })
    const res = store.searchTrains()
    pushToast(res.message)
  }

  function swapRoute () {
    const old = queryDraft.from
    queryDraft.from = queryDraft.to
    queryDraft.to = old
  }

  function applyHotRoute (route) {
    store.useHotRoute(route)
    syncQueryDraft()
    runQuery()
  }

  function quickSelect () {
    const res = store.useQuickBookingSelection()
    pushToast(res.message)
  }

  function seatClass (seat) {
    return {
      active: store.selectedSeatLabel === seat.label,
      warn: seat.sellStatus === 'Limited',
      off: seat.sellStatus === 'Sold Out',
    }
  }

  function pickSeat (label) {
    const res = store.selectSeat(label)
    pushToast(res.message)
  }

  function createPendingOrder () {
    const res = store.createPendingPayment()
    pushToast(res.message)
  }

  function confirmPay () {
    const res = store.confirmPendingPayment()
    pushToast(res.message)
  }

  function cancelPay () {
    const sure = window.confirm('Confirm cancel current pending payment order?')
    if (!sure) return
    const res = store.cancelPendingPayment('manual')
    pushToast(res.message)
  }

  function cancelOrder (orderId) {
    const sure = window.confirm('Confirm refund?')
    if (!sure) return
    const res = store.cancelOrder(orderId)
    pushToast(res.message)
  }

  function rescheduleOrder (orderId) {
    const sure = window.confirm('Confirm reschedule? Current order will be canceled and trains will be re-queried.')
    if (!sure) return
    const res = store.rescheduleOrder(orderId)
    syncQueryDraft()
    pushToast(res.message)
  }

  function joinWaitlist (waitlistId) {
    const res = store.joinWaitlist(waitlistId)
    pushToast(res.message)
  }

  function restoreLatest () {
    const pane = store.restoreLatestAction() || 'home'
    pushToast('Returned to last trip')
    navigateToPane(pane)
  }

  function editPassenger (item) {
    passengerForm.id = item.id
    passengerForm.name = item.name
    passengerForm.certType = item.certType
    passengerForm.certNo = item.certNo
    passengerForm.phone = item.phone
    passengerForm.preference = item.preference || 'Window'
  }

  function resetPassengerForm () {
    passengerForm.id = ''
    passengerForm.name = ''
    passengerForm.certType = 'ID Card'
    passengerForm.certNo = ''
    passengerForm.phone = ''
    passengerForm.preference = 'Window'
  }

  function savePassenger () {
    const payload = { ...passengerForm }
    const res = passengerForm.id ? store.updatePassenger(passengerForm.id, payload) : store.addPassenger(payload)
    pushToast(res.message)
    if (res.ok) resetPassengerForm()
  }

  function removePassenger (passengerId) {
    const sure = window.confirm('Confirm delete this passenger?')
    if (!sure) return
    const res = store.removePassenger(passengerId)
    pushToast(res.message)
  }

  function rebuildWorkspace () {
    store.rebuildWorkspace()
    syncQueryDraft()
    resetPassengerForm()
    orderStatusFilter.value = 'All'
    pushToast('Ticket data refreshed')
  }

  function refreshHotRouteDeck () {
    store.refreshHotRoutes()
    pushToast('Hot routes refreshed')
  }

  let payTimer = null
  function clearPayTimer () {
    if (payTimer) {
      clearInterval(payTimer)
      payTimer = null
    }
  }

  watch(
    () => props.initialPane,
    value => {
      navigateToPane(value, { skipRoute: true })
    },
    { immediate: true },
  )

  watch(
    () => Boolean(store.pendingPayment),
    value => {
      clearPayTimer()
      if (value) {
        payTimer = window.setInterval(() => {
          store.tickPendingPayment()
        }, 1000)
      }
    },
    { immediate: true },
  )

  onMounted(() => {
    store.prepareEntry()
    navigateToPane(props.initialPane, { skipRoute: true })
    syncQueryDraft()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/rail-travel')) {
      store.markAppExit()
    }
  })

  onBeforeUnmount(() => {
    clearPayTimer()
  })
</script>

<style scoped>
.rail-app {
  min-height: 100vh;
  padding: 22px;
  color: #17324a;
  background:
    radial-gradient(circle at top right, rgba(40, 88, 138, 0.18), transparent 24%),
    linear-gradient(180deg, #e7eef6 0%, #f5f0e7 100%);
  font-family: 'Avenir Next', 'PingFang SC', 'Hiragino Sans GB', sans-serif;
}

.rail-app.dark {
  color: #eef4ff;
  background:
    radial-gradient(circle at top right, rgba(113, 163, 222, 0.2), transparent 22%),
    linear-gradient(180deg, #101826 0%, #182538 46%, #0b1119 100%);
}

.station-board,
.signal-banner,
.ticket-panel {
  border-radius: 28px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 22px 42px rgba(18, 53, 83, 0.14);
}

.station-board {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 14px;
  padding: 16px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), transparent 30%),
    linear-gradient(135deg, #143755 0%, #2b5a84 58%, #7ca6cf 100%);
  color: #f5fbff;
}

.kicker,
.section-label,
.signal-metrics span,
.hint-card span,
.stack-card span,
.train-card span,
.summary-strip span,
.history-meta small {
  display: block;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(239, 247, 255, 0.72);
}

.rail-app:not(.dark) .section-label,
.rail-app:not(.dark) .signal-metrics span,
.rail-app:not(.dark) .hint-card span,
.rail-app:not(.dark) .stack-card span,
.rail-app:not(.dark) .train-card span,
.rail-app:not(.dark) .summary-strip span,
.rail-app:not(.dark) .history-meta small {
  color: rgba(23, 50, 74, 0.66);
}

.board-copy h1 {
  margin: 8px 0 0;
  font-size: clamp(24px, 2.8vw, 32px);
  letter-spacing: -0.04em;
}

.session-panel p,
.stack-card p,
.train-card p,
.order-card small,
.pending-card p {
  margin: 8px 0 0;
  line-height: 1.58;
  color: rgba(239, 247, 255, 0.8);
}

.rail-app:not(.dark) .subtitle,
.rail-app:not(.dark) .session-panel p,
.rail-app:not(.dark) .stack-card p,
.rail-app:not(.dark) .train-card p,
.rail-app:not(.dark) .order-card small,
.rail-app:not(.dark) .pending-card p {
  color: rgba(23, 50, 74, 0.74);
}

.board-nav {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.nav-chip,
button,
select,
input {
  font: inherit;
}

.nav-chip {
  padding: 8px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.06);
  color: inherit;
}

.nav-chip strong,
.stack-card strong,
.train-card strong,
.summary-strip strong,
.pending-card strong,
.order-head strong {
  display: block;
  margin-top: 0;
}

.nav-chip.active {
  border-color: rgba(255, 179, 71, 0.5);
  background: linear-gradient(135deg, rgba(255, 179, 71, 0.18), rgba(255, 255, 255, 0.08));
}

.nav-chip span {
  display: none;
}

.session-panel {
  padding: 12px 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.08);
}

.session-panel span {
  display: block;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(239, 247, 255, 0.68);
}

.session-panel strong {
  display: block;
  margin-top: 8px;
  font-size: 22px;
}

.header-actions,
.button-row,
.query-actions,
.filter-row,
.status-filter,
.submit-bar {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.signal-banner {
  margin-top: 16px;
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  gap: 18px;
  align-items: center;
  background: rgba(255, 255, 255, 0.78);
}

.rail-app.dark .signal-banner,
.rail-app.dark .ticket-panel {
  background: rgba(18, 27, 40, 0.9);
}

.signal-banner strong {
  display: block;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.signal-banner p {
  margin: 8px 0 0;
  line-height: 1.55;
}

.journey-focus-banner {
  margin-top: 16px;
  padding: 18px;
  border-radius: 24px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 16px;
  background: rgba(255, 255, 255, 0.92);
}

.focus-copy h2 {
  margin: 4px 0 6px;
  font-size: 32px;
  line-height: 1.2;
}

.focus-copy p {
  margin: 4px 0 0;
  color: rgba(23, 50, 74, 0.8);
}

.focus-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.focus-metrics article {
  padding: 12px 14px;
  border-radius: 18px;
  border: 1px solid rgba(23, 50, 74, 0.12);
  background: rgba(23, 50, 74, 0.02);
}

.focus-actions {
  grid-column: span 2;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.signal-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.signal-metrics article {
  min-width: 118px;
  padding: 12px 14px;
  border-radius: 18px;
  background: rgba(20, 55, 85, 0.08);
}

.signal-metrics strong {
  display: block;
  margin-top: 8px;
  font-size: 28px;
}

.content-shell,
.pane-grid {
  margin-top: 16px;
  display: grid;
  gap: 16px;
}

.home-grid {
  grid-template-columns: 1.35fr 0.85fr;
}

.intent-summary {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.intent-summary strong {
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(23, 50, 74, 0.56);
}

.intent-summary p {
  margin: 4px 0 0;
  line-height: 1.5;
}

.decision-head {
  margin-top: 16px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
  flex-wrap: wrap;
}

.decision-head h3 {
  margin: 6px 0 0;
  font-size: 18px;
  line-height: 1.25;
}

.decision-list {
  margin-top: 12px;
  display: grid;
  gap: 12px;
}

.train-card.decision-card {
  border-radius: 18px;
  padding: 18px;
  background: rgba(255, 255, 255, 0.7);
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.continuity-panel .panel-head h2, .continuity-panel .panel-head .section-label {
  color: #17324a;
}

.continuity-summary {
  background: rgba(23, 50, 74, 0.04);
  border-radius: 16px;
  padding: 16px;
  margin-top: 12px;
}

.continuity-summary strong {
  display: block;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #1f5d98;
}

.continuity-summary .next-action {
  margin-top: 8px;
  font-size: 12px;
  color: rgba(23, 50, 74, 0.7);
}

.risk-callout {
  margin-top: 16px;
  padding: 16px;
  border-radius: 18px;
  background: rgba(255, 214, 167, 0.18);
  border: 1px solid rgba(255, 179, 71, 0.4);
}

.risk-callout strong {
  display: block;
  font-size: 14px;
  margin-bottom: 6px;
}

.risk-meta {
  margin-top: 10px;
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  font-size: 13px;
  color: rgba(23, 50, 74, 0.7);
}

.continuity-actions {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.search-grid,
.checkout-grid {
  grid-template-columns: 1.05fr 0.95fr;
}

.orders-grid {
  grid-template-columns: 1.08fr 0.76fr 0.76fr;
}

.passengers-grid,
.history-grid {
  grid-template-columns: 1.05fr 0.95fr;
}

.ticket-panel {
  padding: 20px;
  background: rgba(255, 255, 255, 0.88);
}

.panel-head,
.order-head,
.history-card {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: flex-start;
}

.panel-head-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.panel-head h2 {
  margin: 8px 0 0;
  font-size: 30px;
  line-height: 1.15;
  font-family: 'Avenir Next Condensed', 'DIN Alternate', 'PingFang SC', sans-serif;
}

.query-grid,
.pending-facts,
.summary-strip,
.form-grid {
  margin-top: 16px;
  display: grid;
  gap: 12px;
}

.query-grid,
.summary-strip {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.pending-facts {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.form-grid.single-col {
  grid-template-columns: 1fr;
}

label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
}

select,
input,
button {
  border-radius: 14px;
  border: 1px solid rgba(20, 55, 85, 0.1);
  padding: 10px 12px;
}

.rail-app.dark select,
.rail-app.dark input {
  background: rgba(255, 255, 255, 0.04);
  color: inherit;
}

button {
  background: #184f93;
  color: white;
  cursor: pointer;
}

button.ghost {
  background: transparent;
  color: inherit;
}

button.light {
  border-color: rgba(255, 255, 255, 0.22);
}

button.inline {
  padding: 8px 10px;
}

button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.route-hints,
.stack-list,
.passenger-row,
.train-list,
.seat-grid {
  margin-top: 16px;
  display: grid;
  gap: 10px;
}

.route-hints {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.hint-card,
.stack-card,
.train-card,
.seat-card,
.pending-card,
.empty-card {
  padding: 16px;
  border-radius: 20px;
  border: 1px solid rgba(20, 55, 85, 0.08);
  background: rgba(20, 55, 85, 0.04);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.empty-card {
  color: rgba(23, 50, 74, 0.64);
  font-size: 14px;
  line-height: 1.6;
  text-align: center;
  padding: 24px 16px;
  background: linear-gradient(180deg, rgba(43, 119, 202, 0.02) 0%, rgba(43, 119, 202, 0.06) 100%);
  border-style: dashed;
}

.empty-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(18, 38, 63, 0.08);
}

.checkout-summary {
  margin-top: 16px;
  padding: 16px;
  border-radius: 18px;
  background: rgba(232, 243, 255, 0.8);
  border: 1px solid rgba(23, 50, 74, 0.12);
}

.checkout-summary.empty {
  opacity: 0.7;
}

.checkout-summary h3 {
  margin: 0 0 8px;
  font-size: 16px;
}

.checkout-summary ul {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: rgba(23, 50, 74, 0.72);
}

.train-card,
.hint-card {
  text-align: left;
}

.train-card.active,
.order-card.active,
.seat-card.active {
  border-color: color-mix(in srgb, var(--rail-accent) 62%, #184f93);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--rail-accent) 20%, transparent);
}

.train-card {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr 0.65fr;
  gap: 12px;
}

.seat-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.seat-card.warn {
  border-color: rgba(255, 179, 71, 0.55);
}

.seat-card.off {
  opacity: 0.45;
}

.passenger-row {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.passenger-chip {
  padding: 12px 14px;
  border-radius: 18px;
  border: 1px solid rgba(20, 55, 85, 0.08);
  background: rgba(20, 55, 85, 0.04);
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
}

.rail-submit-bar {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid rgba(20, 55, 85, 0.08);
  justify-content: space-between;
  align-items: center;
}

.rail-submit-bar p {
  margin: 0;
}

.rail-submit-bar strong {
  display: block;
  margin-top: 6px;
  font-size: 22px;
}

.status-filter button.active {
  background: #184f93;
}

.pill {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
}

.pill.ok {
  background: rgba(62, 179, 105, 0.14);
  color: #1f8f59;
}

.pill.off {
  background: rgba(214, 69, 69, 0.12);
  color: #ca4b4b;
}

.note-card.success {
  border-left: 4px solid rgba(62, 179, 105, 0.72);
}

.note-card.warn,
.wait-card {
  border-left: 4px solid rgba(255, 179, 71, 0.78);
}

.note-card.info {
  border-left: 4px solid rgba(24, 79, 147, 0.72);
}

.history-meta {
  min-width: 170px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.toast {
  position: fixed;
  right: 22px;
  bottom: calc(var(--app-footer-safe-bottom, 118px) + 14px);
  background: rgba(17, 24, 39, 0.92);
  color: #fff;
  border-radius: 10px;
  padding: 10px 14px;
  z-index: 80;
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.2s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (max-width: 1220px) {
  .station-board,
  .home-grid,
  .search-grid,
  .checkout-grid,
  .orders-grid,
  .passengers-grid,
  .history-grid,
  .query-grid,
  .summary-strip,
  .pending-facts,
  .route-hints,
  .passenger-row,
  .seat-grid,
  .train-card {
    grid-template-columns: 1fr;
  }

  .board-nav {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .rail-app {
    padding: 14px;
  }

  .station-board,
  .signal-banner,
  .panel-head,
  .history-card,
  .order-head {
    display: grid;
    grid-template-columns: 1fr;
  }

  .signal-metrics,
  .board-nav {
    grid-template-columns: 1fr;
  }

  .history-meta {
    min-width: 0;
    align-items: flex-start;
  }
}
</style>
