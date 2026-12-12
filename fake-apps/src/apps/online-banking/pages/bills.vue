<template>
  <div class="bills-page">
    <div class="page-title">Utilities</div>
    <div class="tabs-bar">
      <v-btn-toggle
        v-model="activeTab"
        density="compact"
        divided
        mandatory
        rounded="lg"
        variant="outlined"
      >
        <v-btn value="phone">Phone Bill</v-btn>
        <v-btn value="utility">Utilities</v-btn>
        <v-btn value="movie">Movie Tickets</v-btn>
      </v-btn-toggle>
    </div>

    <template v-if="activeTab === 'phone'">
      <v-card>
        <v-card-text>
          <v-text-field v-model="phoneNo" density="comfortable" label="Phone Number" variant="outlined" />
          <v-text-field
            v-model.number="phoneAmount"
            density="comfortable"
            label="Recharge Amount"
            prefix="￥"
            type="number"
            variant="outlined"
          />
          <div class="quick-amounts">
            <v-btn
              v-for="a in [30,50,100,200]"
              :key="a"
              size="small"
              variant="outlined"
              @click="phoneAmount=a"
            >{{ a }} CNY</v-btn>
          </div>
          <v-btn
            block
            class="mt-3"
            color="primary"
            :disabled="!canPhoneCharge"
            @click="handlePhoneCharge"
          >Recharge Now</v-btn>
        </v-card-text>
      </v-card>
    </template>

    <template v-if="activeTab === 'utility'">
      <v-card>
        <v-card-text>
          <v-select v-model="billType" :items="['Water','Electricity','Gas','Internet']" label="Bill Type" variant="outlined" />
          <v-text-field v-model="accountNo" density="comfortable" label="Account Number" variant="outlined" />
          <v-btn
            class="mt-2"
            :disabled="!billType"
            size="small"
            variant="outlined"
            @click="queryBill"
          >Query</v-btn>
          <div v-if="billAmount" class="bill-info">
            <span>Amount Due:</span>
            <span class="amount">{{ formatMoney(billAmount) }} CNY</span>
          </div>
          <v-btn
            block
            class="mt-3"
            color="primary"
            :disabled="!billAmount"
            @click="handlePayBill"
          >Pay Now</v-btn>
        </v-card-text>
      </v-card>
    </template>

    <template v-if="activeTab === 'movie'">
      <v-card>
        <v-card-text>
          <v-select v-model="selectedMovie" :items="movies" label="Select Movie" variant="outlined" />
          <div v-if="selectedMovie" class="ticket-info">
            <span>Price:</span>
            <span class="amount">{{ currentPrice }} CNY</span>
          </div>
          <div class="seat-grid">
            <div v-for="(row, ri) in seats" :key="ri" class="seat-row">
              <span class="seat-label">{{ ri + 1 }}</span>
              <v-btn
                v-for="(seat, ci) in row"
                :key="ci"
                :color="seat === 'taken' ? 'error' : 'success'"
                :disabled="seat === 'taken'"
                size="x-small"
                :variant="selectedSeat === `${ri}-${ci}` ? 'tonal' : `outlined`"
                @click="selectedSeat = `${ri}-${ci}`"
              >{{ ci + 1 }}</v-btn>
            </div>
          </div>
          <v-btn
            block
            class="mt-3"
            color="primary"
            :disabled="!selectedSeat"
            @click="handleBuyTicket"
          >Buy Ticket</v-btn>
        </v-card-text>
      </v-card>
    </template>

    <v-snackbar v-model="store.toast.show" :color="store.toast.type || 'success'" timeout="2500" top>{{ store.toast.message }}</v-snackbar>
    <BottomNav />
  </div>
</template>
<script setup>
  import { computed, ref } from 'vue'
  import BottomNav from '@/apps/online-banking/components/BottomNav.vue'
  import { useBankingStore } from '@/apps/online-banking/stores/banking'
  const store = useBankingStore()
  const activeTab = ref('phone')
  const phoneNo = ref(''), phoneAmount = ref('')
  const billType = ref(''), accountNo = ref(''), billAmount = ref(0)
  const selectedMovie = ref(''), selectedSeat = ref('')
  const movies = ['Full River Red', 'The Wandering Earth 2', 'Boonie Bears', 'Deep Sea', 'Unknown']
  const prices = { 'Full River Red': 35, 'The Wandering Earth 2': 40, 'Boonie Bears': 30, 'Deep Sea': 45, 'Unknown': 38 }
  const seats = Array.from({ length: 5 }).fill(null).map(() => Array.from({ length: 8 }).fill(null).map(() => Math.random() < 0.3 ? 'taken' : 'free'))
  const currentPrice = computed(() => prices[selectedMovie.value] || 0)
  const canPhoneCharge = computed(() => phoneNo.value.length >= 11 && phoneAmount.value > 0 && phoneAmount.value <= store.deposit.balance)
  function formatMoney (n) {
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  function queryBill () {
    billAmount.value = Math.floor(Math.random() * 450) + 50
  }
  function handlePhoneCharge () {
    if (!canPhoneCharge.value) return; store.payBill('Phone Bill Recharge', Number(phoneAmount.value)); phoneAmount.value = ''
  }
  function handlePayBill () {
    if (!billAmount.value) return; store.payBill(billType.value, billAmount.value); billAmount.value = 0
  }
  function handleBuyTicket () {
    if (!selectedMovie.value || !selectedSeat.value) return; store.buyMovieTicket(selectedMovie.value, currentPrice.value); selectedSeat.value = ''
  }
</script>
<style scoped>
.bills-page { padding: 16px 16px 80px; max-width: 600px; margin: 0 auto; }
.page-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; }
.tabs-bar { margin-bottom: 16px; }
.quick-amounts { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
.bill-info { font-size: 14px; margin: 8px 0; }
.bill-info .amount { font-size: 18px; font-weight: 700; color: #ff7043; }
.ticket-info { font-size: 14px; }
.ticket-info .amount { font-size: 18px; font-weight: 700; color: #ff7043; }
.seat-grid { margin: 8px 0; }
.seat-row { display: flex; align-items: center; gap: 4px; margin-bottom: 4px; }
.seat-label { width: 20px; font-size: 12px; color: #666; }
</style>
