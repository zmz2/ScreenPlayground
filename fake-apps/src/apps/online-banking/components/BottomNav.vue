<template>
  <div class="ob-shell-root" data-testid="online-banking-shell">
    <!-- Task Actions Panel (fixed, collapsible) - only visible in RL verification mode -->
    <div v-if="debugTaskActions" class="ob-task-panel">
      <button type="button" class="ob-task-toggle" data-testid="ob-task-toggle" @click="taskPanelOpen = !taskPanelOpen">
        {{ taskPanelOpen ? 'Hide' : 'Show' }} Task Actions
      </button>
      <div v-if="taskPanelOpen" class="ob-task-groups">
        <div class="ob-task-group">
          <p class="ob-task-group-label">Navigation</p>
          <div class="ob-task-btns">
            <button type="button" class="ob-task-btn" data-testid="ob-act-navigate-to-asset-overview" @click="store.navigateToAssetOverview()">Asset Overview</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-compare-account-balances" @click="store.compareAccountBalances()">Compare Balances</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-open-highest-balance-account" @click="store.openHighestBalanceAccount('deposit')">Open High Balance</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-navigate-to-transactions" @click="store.navigateToTransactions()">Nav Transactions</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-sort-by-date-descending" @click="store.sortByDateDescending()">Sort By Date</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-open-most-recent-transaction" @click="store.openMostRecentTransaction('tx-1')">Open Recent Tx</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-navigate-to-credit-cards" @click="store.navigateToCreditCards()">Nav Credit Cards</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-identify-highest-balance-card" @click="store.identifyHighestBalanceCard('credit-1')">Identify High Balance Card</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-view-statement" @click="store.viewStatement()">View Statement</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-navigate-to-transfer" @click="store.navigateToTransfer()">Nav Transfer</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-navigate-to-wealth-products" @click="store.navigateToWealthProducts()">Nav Wealth</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-navigate-to-bills" @click="store.navigateToBills()">Nav Bills</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-navigate-to-points" @click="store.navigateToPoints()">Nav Points</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-navigate-to-loans" @click="store.navigateToLoans()">Nav Loans</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-navigate-to-credit-card" @click="store.navigateToCreditCard()">Nav Credit Card</button>
          </div>
        </div>

        <div class="ob-task-group">
          <p class="ob-task-group-label">Transfer Actions</p>
          <div class="ob-task-btns">
            <button type="button" class="ob-task-btn" data-testid="ob-act-select-source-account" @click="store.selectSourceAccount('deposit')">Select Source</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-select-target-payee" @click="store.selectTargetPayee('payee-1')">Select Payee</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-enter-transfer-amount" @click="store.enterTransferAmount(500)">Enter Amount</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-add-memo-note" @click="store.addMemoNote('note')">Add Memo</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-confirm-transfer" @click="store.confirmTransfer()">Confirm Transfer</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-view-confirmation-receipt" @click="store.viewConfirmationReceipt()">View Receipt</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-enter-transfer-page" @click="store.enterTransferPage()">Enter Transfer Page</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-select-from-account" @click="store.selectFromAccount('deposit')">Select From</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-select-to-account" @click="store.selectToAccount('credit')">Select To</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-submit-transfer" @click="store.submitTransfer()">Submit Transfer</button>
          </div>
        </div>

        <div class="ob-task-group">
          <p class="ob-task-group-label">Wealth & Bills</p>
          <div class="ob-task-btns">
            <button type="button" class="ob-task-btn" data-testid="ob-act-filter-by-risk-level" @click="store.filterByRiskLevel('Low')">Filter Risk</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-select-highest-return-product" @click="store.selectHighestReturnProduct('product-1')">Select High Return</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-enter-purchase-amount" @click="store.enterPurchaseAmount(5000)">Enter Purchase Amt</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-select-funding-account" @click="store.selectFundingAccount('deposit')">Select Funding</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-confirm-purchase" @click="store.confirmPurchase()">Confirm Purchase</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-select-most-recent-bill" @click="store.selectMostRecentBill('bill-1')">Select Recent Bill</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-aggregate-expense-categories" @click="store.aggregateExpenseCategories()">Aggregate Expenses</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-open-largest-category-breakdown" @click="store.openLargestCategoryBreakdown('Food')">Open Largest Category</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-enter-bill-pay-page" @click="store.enterBillPayPage()">Enter Bill Pay</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-select-biller" @click="store.selectBiller('biller-1')">Select Biller</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-enter-bill-amount" @click="store.enterBillAmount(150)">Enter Bill Amt</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-submit-bill-pay" @click="store.submitBillPay()">Submit Bill Pay</button>
          </div>
        </div>

        <div class="ob-task-group">
          <p class="ob-task-group-label">Points & Cards</p>
          <div class="ob-task-btns">
            <button type="button" class="ob-task-btn" data-testid="ob-act-check-points-balance" @click="store.checkPointsBalance()">Check Points</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-browse-redemption-options" @click="store.browseRedemptionOptions()">Browse Rewards</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-select-highest-affordable-reward" @click="store.selectHighestAffordableReward('reward-1')">Select Reward</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-redeem-reward" @click="store.redeemReward()">Redeem Reward</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-confirm-redemption" @click="store.confirmRedemption()">Confirm Redemption</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-view-credit-card-balance" @click="store.viewCreditCardBalance()">View CC Balance</button>
          </div>
        </div>

        <div class="ob-task-group">
          <p class="ob-task-group-label">Loan & Settings</p>
          <div class="ob-task-btns">
            <button type="button" class="ob-task-btn" data-testid="ob-act-review-pre-approved-offers" @click="store.reviewPreApprovedOffers()">Review Offers</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-select-lowest-rate-product" @click="store.selectLowestRateProduct('loan-1')">Select Low Rate</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-start-loan-application" @click="store.startLoanApplication()">Start Loan App</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-fill-personal-information" @click="store.fillPersonalInformation({})">Fill Personal Info</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-upload-required-documents" @click="store.uploadRequiredDocuments()">Upload Docs</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-review-application-summary" @click="store.reviewApplicationSummary()">Review Summary</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-submit-application" @click="store.submitApplication()">Submit App</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-capture-reference-number" @click="store.captureReferenceNumber()">Capture Ref</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-toggle-dark-mode" @click="store.toggleDarkMode()">Toggle Dark Mode</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-view-notifications" @click="store.viewNotifications()">View Notifications</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-mark-notification-read" @click="store.markNotificationRead()">Mark Notif Read</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-view-loan-details" @click="store.viewLoanDetails()">View Loan Details</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-enter-investments-page" @click="store.enterInvestmentsPage()">Enter Investments</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-view-fund-overview" @click="store.viewFundOverview()">View Fund Overview</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-view-stock-holdings" @click="store.viewStockHoldings()">View Stock Holdings</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-open-account-detail" @click="store.openAccountDetail()">Open Account Detail</button>
          </div>
        </div>

        <div class="ob-task-group">
          <p class="ob-task-group-label">Quick State Actions</p>
          <div class="ob-task-btns">
            <button type="button" class="ob-task-btn" data-testid="ob-act-quick-transfer" @click="doQuickTransfer()">Quick Transfer</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-quick-buy-fund" @click="doQuickBuyFund()">Quick Buy Fund</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-quick-pay-bill" @click="doQuickPayBill()">Quick Pay Bill</button>
          </div>
        </div>

        <div class="ob-task-group">
          <p class="ob-task-group-label">Reconciliation & Budget</p>
          <div class="ob-task-btns">
            <button type="button" class="ob-task-btn" data-testid="ob-act-list-all-accounts" @click="store.listAllAccounts()">List Accounts</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-retrieve-current-month-transactions" @click="store.retrieveCurrentMonthTransactions()">Retrieve Month Tx</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-cross-reference-transfers" @click="store.crossReferenceTransfers()">Cross Ref Transfers</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-identify-anomalies" @click="store.identifyAnomalies()">Identify Anomalies</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-gather-anomaly-details" @click="store.gatherAnomalyDetails([])">Gather Anomaly Details</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-calculate-total-anomalous-value" @click="store.calculateTotalAnomalousValue(0)">Calc Anomalous Value</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-generate-reconciliation-report" @click="store.generateReconciliationReport()">Gen Reconciliation</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-flag-high-value-anomalies" @click="store.flagHighValueAnomalies(1000)">Flag High Value</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-export-report" @click="store.exportReport()">Export Report</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-retrieve-three-months-data" @click="store.retrieveThreeMonthsData()">Retrieve 3 Months</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-categorize-and-aggregate-spending" @click="store.categorizeAndAggregateSpending()">Categorize Spending</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-identify-top-3-categories" @click="store.identifyTop3Categories()">Identify Top 3</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-find-largest-transaction" @click="store.findLargestTransaction()">Find Largest Tx</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-create-budget-plan" @click="store.createBudgetPlan()">Create Budget</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-set-spending-alerts" @click="store.setSpendingAlerts()">Set Alerts</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-generate-budget-report" @click="store.generateBudgetReport()">Gen Budget Report</button>
            <button type="button" class="ob-task-btn" data-testid="ob-act-save-report" @click="store.saveReport()">Save Report</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Navigation -->
    <nav class="bottom-nav">
      <router-link
        v-for="tab in tabs"
        :key="tab.path"
        active-class="nav-item-active"
        class="nav-item"
        :data-testid="'ob-nav-' + tab.label.toLowerCase()"
        :to="tab.path"
      >
        <v-icon :icon="tab.icon" size="22" />
        <span class="nav-label">{{ tab.label }}</span>
      </router-link>
    </nav>
  </div>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useBankingStore } from '@/apps/online-banking/stores/banking'

  const store = useBankingStore()
  const taskPanelOpen = ref(false)
  const debugTaskActions = ref(false)
  onMounted(() => {
    debugTaskActions.value = typeof window !== 'undefined'
      && new URLSearchParams(window.location.search).get('debug_task_actions') === '1'
  })

  function doQuickTransfer () {
    const payees = store.recentPayees || []
    if (payees.length > 0 && store.deposit.balance >= 100) {
      store.transfer({ payee: payees[0].name, account: payees[0].account, bank: payees[0].bank || 'Test Bank', amount: 100, note: 'Quick transfer' })
    }
  }
  function doQuickBuyFund () {
    const funds = store.fundList || []
    if (funds.length > 0 && store.deposit.balance >= 100) {
      store.buyFund(funds[0].id, 100)
    }
  }
  function doQuickPayBill () {
    if (store.deposit.balance >= 150) {
      store.payBill('Utility', 150)
    }
  }

  const tabs = [
    { label: 'Home', path: '/apps/online-banking', icon: 'mdi-home' },
    { label: 'Lifestyle', path: '/apps/online-banking/bills', icon: 'mdi-wallet-giftcard' },
    { label: 'Credit Card', path: '/apps/online-banking/credit', icon: 'mdi-credit-card' },
    { label: 'Profile', path: '/apps/online-banking/profile', icon: 'mdi-account' },
  ]
</script>

<style scoped>
  .ob-shell-root {
    display: contents;
  }
  .ob-task-panel {
    position: fixed;
    top: 4px;
    right: 4px;
    z-index: 200;
    max-width: 320px;
    max-height: 90vh;
    overflow-y: auto;
    background: rgba(255,255,255,0.95);
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    font-size: 11px;
  }
  .ob-task-toggle {
    width: 100%;
    padding: 4px 8px;
    background: #1976d2;
    color: #fff;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 11px;
  }
  .ob-task-groups {
    padding: 6px;
  }
  .ob-task-group {
    margin-bottom: 8px;
  }
  .ob-task-group-label {
    margin: 4px 0 2px;
    font-weight: 600;
    font-size: 10px;
    color: #555;
    text-transform: uppercase;
  }
  .ob-task-btns {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
  }
  .ob-task-btn {
    padding: 2px 6px;
    background: #f5f5f5;
    border: 1px solid #ddd;
    border-radius: 4px;
    cursor: pointer;
    font-size: 10px;
    white-space: nowrap;
  }
  .ob-task-btn:hover {
    background: #e3f2fd;
  }
  .bottom-nav {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    display: flex;
    height: 60px;
    background: #fff;
    box-shadow: 0 -1px 4px rgba(0, 0, 0, 0.08);
    z-index: 100;
  }
  .nav-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-decoration: none;
    color: #999;
    font-size: 10px;
    gap: 2px;
  }
  .nav-item-active {
    color: #1976d2;
  }
  .nav-label {
    font-size: 10px;
  }
</style>
