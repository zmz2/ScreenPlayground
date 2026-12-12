<template>
  <v-container class="challenge-page" data-testid="learning-challenge-page" fluid>
    <div class="bg-grid" />
    <div class="bg-orb bg-orb--1" />
    <div class="bg-orb bg-orb--2" />

    <v-row align="center" class="mb-4" justify="space-between">
      <div class="page-hero">
        <div class="breadcrumb">
          <button class="breadcrumb-link" @click="router.push('/apps/learning-hub')">Today's Learning</button>
          <svg class="breadcrumb-sep" fill="none" viewBox="0 0 12 12"><path
            d="M4 2l4 4-4 4"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.2"
          /></svg>
          <span class="breadcrumb-current">Weekly Challenge</span>
        </div>
        <h1 class="page-title">{{ store.challenge?.label || 'This Week\'s Challenge' }}</h1>
        <div v-if="store.challenge?.progress >= store.challenge?.target" class="challenge-passed-badge">
          <svg fill="none" viewBox="0 0 14 14"><path
            d="M2 7l3.5 3.5L12 3.5"
            stroke="white"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
          /></svg>
          Challenge Achieved
        </div>
      </div>
      <div class="d-flex ga-2 nav-btns">
        <v-btn variant="text" @click="router.push('/apps/learning-hub')">Today's Learning</v-btn>
        <v-btn data-testid="learning-challenge-open-history" variant="text" @click="router.push('/apps/learning-hub/history')">Learning History</v-btn>
      </div>
    </v-row>

    <!-- Challenge Progress Banner -->
    <div class="challenge-banner" :class="{ 'challenge-banner--done': challengeComplete }">
      <div class="challenge-banner__left">
        <div class="challenge-banner__icon">
          <svg fill="none" viewBox="0 0 24 24">
            <path d="M12 2L14.8 8.7L22 9.8L17 15.2L18.1 22.4L12 19L5.9 22.4L7 15.2L2 9.8L9.2 8.7L12 2Z" fill="currentColor" />
          </svg>
        </div>
        <div>
          <p class="challenge-banner__title">{{ challengeComplete ? 'Challenge Completed' : 'Challenge In Progress' }}</p>
          <p class="challenge-banner__sub">{{ store.challenge?.reward || 'Complete challenge to claim reward' }}</p>
        </div>
      </div>
      <div class="challenge-banner__progress">
        <div class="challenge-progress-ring">
          <svg viewBox="0 0 60 60">
            <circle
              class="ring-bg"
              cx="30"
              cy="30"
              fill="none"
              r="26"
              stroke-width="4"
            />
            <circle
              class="ring-fill"
              cx="30"
              cy="30"
              fill="none"
              r="26"
              :stroke-dasharray="`${challengePercent * 1.63}, 163`"
              stroke-width="4"
            />
          </svg>
          <span class="ring-text">{{ challengePercent }}%</span>
        </div>
        <div class="challenge-banner__nums">
          <span class="challenge-progress__current">{{ store.challenge?.progress || 0 }}</span>
          <span class="challenge-progress__sep">/</span>
          <span class="challenge-progress__target">{{ store.challenge?.target || 0 }}</span>
        </div>
        <p class="challenge-banner__days">{{ store.challenge?.daysLeft || 0 }} days left</p>
      </div>
    </div>

    <v-row class="mt-4" dense>
      <v-col cols="12" lg="8">
        <!-- Checklist Card -->
        <v-card class="checklist-card" elevation="0">
          <div class="checklist-card__accent" />
          <div class="checklist-card__header">
            <div class="checklist-card__title-row">
              <svg class="checklist-icon" fill="none" viewBox="0 0 20 20"><path d="M9 2L10.8 6.2L15 6.8L12 10L12.8 14L9 12L5.2 14L6 10L3 6.8L7.2 6.2L9 2Z" fill="#F5A623" /></svg>
              <span>Challenge Checklist</span>
            </div>
          </div>
          <v-divider />
          <div class="checklist">
            <div
              v-for="(item, cidx) in checklist"
              :key="item.id"
              class="checklist-item"
              :class="{ 'checklist-item--done': item.done }"
              :style="{ '--entrance-delay': cidx * 60 + 'ms' }"
            >
              <div class="checklist-item__check">
                <svg v-if="item.done" fill="none" viewBox="0 0 16 16"><circle cx="8" cy="8" fill="#2B8C6F" r="7" /><path
                  d="M4.5 8l2.5 2.5L11.5 5"
                  stroke="white"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.5"
                /></svg>
                <svg v-else fill="none" viewBox="0 0 16 16"><circle
                  cx="8"
                  cy="8"
                  r="7"
                  stroke="rgba(43,36,32,0.2)"
                  stroke-width="1.5"
                /></svg>
              </div>
              <span class="checklist-item__label">{{ item.label }}</span>
            </div>
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" lg="4">
        <!-- Submit Card -->
        <v-card class="submit-card" elevation="0">
          <div class="submit-card__glow" />
          <div class="submit-card__accent" />
          <div class="submit-card__body">
            <div class="submit-card__trophy">
              <svg fill="none" viewBox="0 0 48 48">
                <path d="M24 4L28.8 16.7L42 18.4L33 28.3L35.2 41.6L24 35L12.8 41.6L15 28.3L6 18.4L19.2 16.7L24 4Z" fill="#F5A623" opacity="0.2" />
                <path d="M24 4L28.8 16.7L42 18.4L33 28.3L35.2 41.6L24 35L12.8 41.6L15 28.3L6 18.4L19.2 16.7L24 4Z" stroke="#F5A623" stroke-linejoin="round" stroke-width="2" />
                <path d="M18 42h12M24 35v7" stroke="#F5A623" stroke-linecap="round" stroke-width="2" />
              </svg>
            </div>
            <div class="submit-card__info">
              <p class="submit-card__title">Submit Weekly Challenge</p>
              <p class="submit-card__desc">Complete all checklist items to submit your challenge and claim this week's reward.</p>
            </div>
            <div class="submit-card__stats">
              <div class="submit-stat">
                <span class="submit-stat__val">{{ store.studyHealth.progress }}%</span>
                <span class="submit-stat__lbl">Course Progress</span>
              </div>
              <div class="submit-stat">
                <span class="submit-stat__val">{{ store.studyHealth.mastery }}%</span>
                <span class="submit-stat__lbl">Mastery</span>
              </div>
              <div class="submit-stat">
                <span class="submit-stat__val">{{ store.reviewCompletedCount }}</span>
                <span class="submit-stat__lbl">Reviews Completed</span>
              </div>
            </div>
            <v-btn
              block
              class="btn-submit"
              color="primary"
              data-testid="learning-challenge-submit"
              :disabled="!challengeComplete || submittingChallenge"
              :loading="submittingChallenge"
              size="large"
              variant="flat"
              @click="submit"
            >
              <svg v-if="challengeComplete && !submittingChallenge" fill="none" style="width:14px;height:14px;margin-right:4px" viewBox="0 0 16 16"><path
                d="M3 8l3.5 3.5L13 5"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
              /></svg>
              {{ submittingChallenge ? 'Submitting...' : (challengeComplete ? 'Submit Weekly Challenge' : 'Keep Going') }}
            </v-btn>
            <v-alert
              v-if="store.challengeStatus !== 'pending'"
              class="mt-3"
              data-testid="learning-challenge-status"
              density="comfortable"
              type="success"
              variant="tonal"
            >
              {{ store.challengeStatus === 'passed' ? 'Challenge Passed' : store.challengeStatus }}
            </v-alert>
          </div>
        </v-card>

        <!-- Summary Cards -->
        <div class="summary-tiles mt-3">
          <div class="summary-tile">
            <span class="summary-tile__label">Challenge Progress</span>
            <span class="summary-tile__val">{{ store.challenge?.progress || 0 }}/{{ store.challenge?.target || 0 }}</span>
            <span class="summary-tile__note">{{ store.challenge?.daysLeft || 0 }} days left</span>
          </div>
          <div class="summary-tile">
            <span class="summary-tile__label">Quiz Score</span>
            <span class="summary-tile__val">{{ store.quiz.score || 0 }}</span>
            <span class="summary-tile__note">From latest quiz</span>
          </div>
        </div>
      </v-col>
    </v-row>

    <!-- Toast Notification -->
    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
          <path d="M12 6v6l4 2m4-4a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
        </svg>
        {{ toastText }}
      </aside>
    </transition>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useLearningHubStore } from '@/apps/learning-hub/stores/learningHub'

  const store = useLearningHubStore()
  const router = useRouter()

  const toastText = ref('')
  let toastTimer = null
  const submittingChallenge = ref(false)

  function showToast (message, duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const checklist = computed(() => store.challenge?.checklist || [])

  const challengeComplete = computed(() => {
    return Number(store.challenge?.progress || 0) >= Number(store.challenge?.target || 0)
  })

  const challengePercent = computed(() => {
    const p = Number(store.challenge?.progress || 0)
    const t = Number(store.challenge?.target || 1)
    return Math.min(100, Math.round((p / t) * 100))
  })

  const summaryCards = computed(() => {
    return [
      { label: 'Challenge Progress', value: `${store.challenge?.progress || 0}/${store.challenge?.target || 0}`, note: `${store.challenge?.daysLeft || 0} days left` },
      { label: 'Course Progress', value: `${store.studyHealth.progress}%`, note: `Mastery ${store.studyHealth.mastery}%` },
      { label: 'Reviews Completed', value: store.reviewCompletedCount, note: `${store.pendingReviewCount} pending` },
      { label: 'Quiz Score', value: store.quiz.score || 0, note: 'From latest quiz' },
    ]
  })

  async function submit () {
    if (submittingChallenge.value) return
    submittingChallenge.value = true
    const result = await store.submitWeeklyChallenge()
    if (!result || result.status === 'error') {
      showToast('Challenge submission failed, please try again')
    }
    setTimeout(() => {
      submittingChallenge.value = false
    }, 400)
  }

  onMounted(async () => {
    await store.prepareEntry()
  })
</script>

<style scoped>
.challenge-page {
  position: relative;
  max-width: 1240px;
  margin: 0 auto;
  padding: 18px 14px 24px;
  background:
    radial-gradient(circle at 95% 5%, rgba(245, 166, 35, 0.09) 0%, transparent 42%),
    radial-gradient(circle at 5% 88%, rgba(232, 99, 74, 0.06) 0%, transparent 36%),
    linear-gradient(180deg, #FFF9F6 0%, #FFFCF9 50%, #F7F4F0 100%);
  min-height: 100vh;
  overflow: hidden;
}

.bg-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    linear-gradient(rgba(245,166,35,0.02) 1px, transparent 1px),
    linear-gradient(90deg, rgba(245,166,35,0.02) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%);
  -webkit-mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%);
}

.bg-orb {
  position: fixed;
  border-radius: 50%;
  pointer-events: none;
  z-index: 0;
}

.bg-orb--1 {
  top: -80px;
  right: -80px;
  width: 320px;
  height: 320px;
  background: radial-gradient(circle, rgba(245,166,35,0.08) 0%, transparent 70%);
}

.bg-orb--2 {
  bottom: 40px;
  left: -60px;
  width: 240px;
  height: 240px;
  background: radial-gradient(circle, rgba(232,99,74,0.06) 0%, transparent 70%);
}

/* Hero */
.page-hero { position: relative; z-index: 1; }

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.breadcrumb-link {
  background: none;
  border: none;
  padding: 0;
  font-size: 0.78rem;
  color: rgba(245,166,35,0.7);
  font-weight: 600;
  cursor: pointer;
  transition: color 0.15s;
}

.breadcrumb-link:hover { color: #F5A623; }

.breadcrumb-sep {
  width: 12px;
  height: 12px;
  color: rgba(43,36,32,0.3);
}

.breadcrumb-current {
  font-size: 0.78rem;
  color: rgba(43,36,32,0.5);
  font-weight: 500;
}

.page-label {
  margin: 0;
  font-size: 0.74rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(245, 166, 35, 0.7);
  font-weight: 600;
}

.page-title {
  margin: 4px 0 0;
  font-size: 1.85rem;
  font-weight: 900;
  color: #2B2420;
  letter-spacing: -0.02em;
}

.challenge-passed-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 8px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(43,140,111,0.1);
  border: 1px solid rgba(43,140,111,0.25);
  color: #2B8C6F;
  font-size: 0.72rem;
  font-weight: 700;
}

.challenge-passed-badge svg { width: 12px; height: 12px; }

.nav-btns { flex-shrink: 0; position: relative; z-index: 1; }

/* Challenge Banner */
.challenge-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 16px 20px;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(255,255,255,0.98), rgba(255,250,235,0.7));
  border: 1.5px solid rgba(245,166,35,0.2);
  box-shadow: 0 4px 24px rgba(245,166,35,0.08);
  position: relative;
  z-index: 1;
  animation: slide-in 0.4s ease-out both;
}

@keyframes slide-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.challenge-banner--done {
  background: linear-gradient(135deg, rgba(255,255,255,0.98), rgba(240,253,244,0.7));
  border-color: rgba(43,140,111,0.25);
}

.challenge-banner__left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.challenge-banner__icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: rgba(245,166,35,0.12);
  flex-shrink: 0;
  animation: trophy-shine 3s ease-in-out infinite;
}

.challenge-banner--done .challenge-banner__icon { background: rgba(43,140,111,0.12); }

@keyframes trophy-shine {
  0%, 100% { transform: scale(1) rotate(0deg); }
  50% { transform: scale(1.05) rotate(3deg); }
}

.challenge-banner__icon svg { width: 24px; height: 24px; color: #F5A623; }
.challenge-banner--done .challenge-banner__icon svg { color: #2B8C6F; }

.challenge-banner__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 800;
  color: #2B2420;
}

.challenge-banner__sub {
  margin: 4px 0 0;
  font-size: 0.78rem;
  color: rgba(43,36,32,0.5);
}

.challenge-banner__progress {
  display: flex;
  align-items: center;
  gap: 14px;
}

.challenge-progress-ring {
  position: relative;
  width: 60px;
  height: 60px;
  flex-shrink: 0;
}

.challenge-progress-ring svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.ring-bg { stroke: rgba(245,166,35,0.15); }

.ring-fill {
  stroke: #F5A623;
  stroke-linecap: round;
  transition: stroke-dasharray 0.6s ease;
  filter: drop-shadow(0 0 5px rgba(245,166,35,0.4));
}

.challenge-banner--done .ring-fill { stroke: #2B8C6F; filter: drop-shadow(0 0 5px rgba(43,140,111,0.4)); }

.ring-text {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 0.7rem;
  font-weight: 800;
  color: #F5A623;
  letter-spacing: -0.02em;
}

.challenge-banner--done .ring-text { color: #2B8C6F; }

.challenge-banner__nums {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.challenge-progress__current {
  font-size: 1.4rem;
  font-weight: 900;
  color: #2B2420;
}

.challenge-progress__sep {
  font-size: 1rem;
  color: rgba(43,36,32,0.3);
}

.challenge-progress__target {
  font-size: 1rem;
  font-weight: 600;
  color: rgba(43,36,32,0.4);
}

.challenge-banner__days {
  margin: 0;
  font-size: 0.72rem;
  color: rgba(43,36,32,0.45);
  font-weight: 600;
}

/* Checklist Card */
.checklist-card {
  position: relative;
  border-radius: 20px;
  background: rgba(255,255,255,0.97);
  border: 1.5px solid rgba(245,166,35,0.1);
  box-shadow: 0 4px 24px rgba(245,166,35,0.07);
  overflow: hidden;
}

.checklist-card__accent {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #F5A623, #FFD54F, #F5A623);
}

.checklist-card__header {
  padding: 18px 20px 14px;
}

.checklist-card__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1rem;
  font-weight: 800;
  color: #2B2420;
}

.checklist-icon { width: 18px; height: 18px; }

.checklist {
  padding: 12px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.checklist-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255,255,255,0.97);
  border: 1.5px solid rgba(0,0,0,0.05);
  animation: check-in 0.4s ease-out both;
  animation-delay: var(--entrance-delay, 0ms);
  transition: transform 0.15s, box-shadow 0.15s;
}

@keyframes check-in {
  from { opacity: 0; transform: translateX(-8px); }
  to { opacity: 1; transform: translateX(0); }
}

.checklist-item:hover {
  transform: translateX(4px);
  box-shadow: 0 4px 16px rgba(0,0,0,0.06);
}

.checklist-item--done {
  background: rgba(43,140,111,0.04);
  border-color: rgba(43,140,111,0.15);
}

.checklist-item--done .checklist-item__label {
  color: rgba(43,36,32,0.4);
  text-decoration: line-through;
}

.checklist-item__check {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}

.checklist-item__check svg { width: 24px; height: 24px; }

.checklist-item__label {
  font-size: 0.9rem;
  font-weight: 600;
  color: #2B2420;
  transition: color 0.2s;
}

/* Submit Card */
.submit-card {
  position: relative;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(255,255,255,0.98), rgba(255,250,235,0.7));
  border: 2px solid rgba(245,166,35,0.25);
  box-shadow: 0 4px 24px rgba(245,166,35,0.1);
  overflow: hidden;
}

.submit-card__glow {
  position: absolute;
  top: -24px;
  right: -24px;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(245,166,35,0.2) 0%, transparent 70%);
  pointer-events: none;
}

.submit-card__accent {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #F5A623, #FFD54F, #F5A623);
}

.submit-card__body {
  padding: 24px 20px;
}

.submit-card__trophy {
  display: flex;
  justify-content: center;
  margin-bottom: 16px;
}

.submit-card__trophy svg { width: 64px; height: 64px; }

.submit-card__info {
  text-align: center;
  margin-bottom: 16px;
}

.submit-card__title {
  margin: 0 0 6px;
  font-size: 1.05rem;
  font-weight: 800;
  color: #2B2420;
}

.submit-card__desc {
  margin: 0;
  font-size: 0.8rem;
  color: rgba(43,36,32,0.5);
  line-height: 1.5;
}

.submit-card__stats {
  display: flex;
  justify-content: space-around;
  padding: 14px 0;
  border-top: 1px solid rgba(245,166,35,0.15);
  border-bottom: 1px solid rgba(245,166,35,0.15);
  margin-bottom: 16px;
}

.submit-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.submit-stat__val {
  font-size: 1.2rem;
  font-weight: 900;
  color: #2B2420;
}

.submit-stat__lbl {
  font-size: 0.65rem;
  color: rgba(43,36,32,0.5);
  font-weight: 600;
  margin-top: 2px;
}

.btn-submit {
  border-radius: 999px !important;
  font-weight: 700 !important;
  font-size: 0.92rem !important;
  background: linear-gradient(135deg, #F5A623 0%, #FFD54F 100%) !important;
  box-shadow: 0 4px 16px rgba(245,166,35,0.35) !important;
  color: #2B2420 !important;
  transition: box-shadow 0.2s, transform 0.2s !important;
}

.btn-submit:hover:not(:disabled) {
  box-shadow: 0 6px 24px rgba(245,166,35,0.5) !important;
  transform: translateY(-2px);
}

.btn-submit:disabled {
  background: rgba(43,36,32,0.1) !important;
  color: rgba(43,36,32,0.4) !important;
  box-shadow: none !important;
}

/* Summary Tiles */
.summary-tiles {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

/* Toast Notification */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #F5A623, #FFD54F);
  color: #2B2420;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 16px rgba(245, 166, 35, 0.4);
  z-index: 9999;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}

.summary-tile {
  padding: 14px 16px;
  border-radius: 16px;
  background: rgba(255,255,255,0.97);
  border: 1px solid rgba(232,99,74,0.1);
  box-shadow: 0 4px 20px rgba(232,99,74,0.07);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.summary-tile__label {
  font-size: 0.7rem;
  color: rgba(43,36,32,0.5);
  font-weight: 600;
}

.summary-tile__val {
  font-size: 1.3rem;
  font-weight: 900;
  color: #2B2420;
  letter-spacing: -0.02em;
}

.summary-tile__note {
  font-size: 0.7rem;
  color: rgba(43,36,32,0.48);
}

/* Responsive */
@media (max-width: 980px) {
  .challenge-banner { flex-direction: column; align-items: flex-start; }
  .challenge-banner__progress { width: 100%; }
}

@media (max-width: 600px) {
  .summary-tiles { grid-template-columns: 1fr; }
}
</style>
