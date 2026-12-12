<template>
  <JobSimulatorLayout :current-page="currentPage">
    <main class="job-stage-layout">
      <section class="job-page-grid">
        <!-- Mentor List -->
        <article class="job-panel mentor-list-panel">
          <header class="job-head">
            <div>
              <h2>Virtual Mentor Pool</h2>
              <p>Select an industry mentor for resume, interview, and offer advice.</p>
            </div>
          </header>

          <div class="mentor-grid">
            <div
              v-for="mentor in store.mentorNetwork"
              :key="mentor.id"
              class="mentor-card"
              :class="{ active: mentor.id === store.selectedMentorId, unavailable: !mentor.available }"
              @click="selectMentor(mentor.id)"
            >
              <div class="mentor-avatar">{{ mentor.avatar }}</div>
              <div class="mentor-info">
                <strong>{{ mentor.name }}</strong>
                <small>{{ mentor.title }} · {{ mentor.experience }}</small>
                <small>{{ mentor.industry }} Industry</small>
              </div>
              <div class="mentor-tags">
                <span v-for="exp in mentor.expertise" :key="exp" class="tag">{{ exp }}</span>
              </div>
              <div class="mentor-stats">
                <span>Rating {{ mentor.rating }}</span>
                <span>{{ mentor.sessions }} sessions</span>
              </div>
              <button
                class="job-btn"
                :disabled="!mentor.available"
                type="button"
              >
                {{ mentor.available ? 'Connect' : 'Busy' }}
              </button>
            </div>
          </div>
        </article>

        <!-- ConsultingChat Area -->
        <article class="job-panel mentor-chat-panel">
          <header class="job-head">
            <div>
              <h2>Mentor Consultation</h2>
              <p v-if="currentSession">Currently chatting with {{ currentSession.mentorName }}</p>
              <p v-else>Select a mentor to start consulting</p>
            </div>
          </header>

          <div v-if="currentSession" class="chat-container">
            <div class="chat-messages">
              <div
                v-for="(msg, idx) in currentSession.messages"
                :key="idx"
                class="chat-message"
                :class="msg.from"
              >
                <div class="bubble">
                  <p>{{ msg.text }}</p>
                  <small>{{ msg.at }}</small>
                </div>
              </div>
            </div>
            <div class="chat-input">
              <input
                v-model="userMessage"
                placeholder="Enter your question..."
                type="text"
                @keyup.enter="sendMessage"
              >
              <button class="job-btn" type="button" @click="sendMessage">Send</button>
            </div>
          </div>
          <div v-else class="empty-chat">
            <p>👈 Select a mentor from the left panel to start consulting</p>
          </div>
        </article>

        <!-- ResumeReview -->
        <article class="job-panel resume-review-panel">
          <header class="job-head">
            <div>
              <h2>Resume Review Wall</h2>
              <p>Get anonymous feedback and suggestions from virtual HR.</p>
            </div>
            <button
              class="job-btn"
              :disabled="store.resumeReviews.length > 0"
              type="button"
              @click="requestReview"
            >
              {{ store.resumeReviews.length > 0 ? 'Review Received' : 'Request Review' }}
            </button>
          </header>

          <div v-if="store.resumeReviews.length === 0" class="empty-review">
            <p>Click "Request Review" to get resume feedback from 3 virtual HRs</p>
          </div>

          <div v-else class="review-list">
            <div v-for="review in store.resumeReviews" :key="review.id" class="review-card">
              <div class="review-header">
                <strong>{{ review.reviewer }}</strong>
                <small>{{ review.role }} · {{ review.experience }}</small>
                <span class="rating">{{ '⭐'.repeat(review.rating) }}</span>
              </div>
              <p class="review-comment">{{ review.comments }}</p>
              <p class="review-suggestion"><strong>Suggestion:</strong> {{ review.suggestions }}</p>
            </div>
          </div>
        </article>

        <!-- Salary Negotiation -->
        <article class="job-panel negotiation-panel">
          <header class="job-head">
            <div>
              <h2>Salary Negotiation Practice</h2>
              <p v-if="store.activeNegotiation">Negotiating with {{ store.activeNegotiation.companyName }}</p>
              <p v-else>Select an offer to start negotiating</p>
            </div>
          </header>

          <div v-if="!hasOffers" class="empty-negotiation">
            <p>You need to receive an offer first to negotiate salary</p>
          </div>

          <div v-else-if="!store.activeNegotiation" class="negotiation-start">
            <select v-model="selectedOfferId">
              <option value="">Select an Offer to Negotiate</option>
              <option v-for="offer in offerOptions" :key="offer.id" :value="offer.id">
                {{ offer.companyName }} - {{ offer.title }}
              </option>
            </select>
            <button class="job-btn" type="button" @click="startNegotiation">Start Negotiation</button>
          </div>

          <div v-else class="negotiation-flow">
            <div class="negotiation-rounds">
              <div v-for="(round, idx) in store.activeNegotiation.history" :key="idx" class="round-item">
                <div class="round-header">
                  <strong>Round {{ round.round }}: {{ round.topic }}</strong>
                </div>
                <p class="user-choice">You: {{ round.userChoice }}</p>
                <p class="hr-response">HR: {{ round.hrResponse }}</p>
              </div>
            </div>

            <div v-if="!store.activeNegotiation.completed" class="negotiation-choices">
              <p v-if="currentScenario"><strong>Current Topic: {{ currentScenario.topic }}</strong></p>
              <div class="choice-buttons">
                <button
                  v-for="(option, idx) in currentScenario?.options"
                  :key="idx"
                  class="job-btn ghost"
                  type="button"
                  @click="makeChoice(idx)"
                >
                  {{ option }}
                </button>
              </div>
            </div>

            <div v-else class="negotiation-complete">
              <p><strong>Negotiation Complete!</strong></p>
              <button class="job-btn" type="button" @click="resetNegotiation">Start New Negotiation</button>
            </div>
          </div>
        </article>
      </section>
    </main>
  </JobSimulatorLayout>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import JobSimulatorLayout from '@/apps/job-simulator/components/JobSimulatorLayout.vue'
  import { enterJobStage } from '@/apps/job-simulator/components/stageRuntime'
  import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'
  import '@/apps/job-simulator/components/job-simulator-pages.css'

  const store = useJobSimulatorStore()
  const currentPage = 'network'
  const userMessage = ref('')
  const selectedOfferId = ref('')
  const feedback = ref('')

  const currentSession = computed(() => {
    const sessions = store.mentorSessions || []
    return sessions.findLast ? sessions.findLast(s => s.mentorId === store.selectedMentorId) : sessions.findLast(s => s.mentorId === store.selectedMentorId) || null
  })

  const hasOffers = computed(() => {
    return store.applications.some(a => a.stage === 'Offer Received')
  })

  const offerOptions = computed(() => {
    return store.applications.filter(a => a.stage === 'Offer Received')
  })

  const currentScenario = computed(() => {
    if (!store.activeNegotiation) return null
    const round = store.activeNegotiation.currentRound
    if (round >= store.activeNegotiation.scenarios.length) return null
    return store.activeNegotiation.scenarios[round]
  })

  function selectMentor (mentorId) {
    const result = store.startMentorSession(mentorId)
    feedback.value = result.message || 'Connected to mentor'
  }

  function sendMessage () {
    if (!userMessage.value.trim() || !currentSession.value) return

    store.sendMentorMessage(currentSession.value.id, userMessage.value.trim())
    userMessage.value = ''
  }

  function requestReview () {
    const result = store.requestResumeReview()
    feedback.value = result.message
  }

  function startNegotiation () {
    if (!selectedOfferId.value) {
      feedback.value = 'Please select an offer'
      return
    }

    const result = store.startNegotiation(selectedOfferId.value)
    feedback.value = result.message || 'Starting negotiation'
  }

  function makeChoice (optionIndex) {
    const scenarioIndex = store.activeNegotiation.currentRound
    const result = store.negotiateRound(scenarioIndex, optionIndex)

    if (result.completed) {
      feedback.value = 'Salary negotiation complete!'
    }
  }

  function resetNegotiation () {
    store.activeNegotiation = null
    selectedOfferId.value = ''
  }

  onMounted(() => {
    enterJobStage(store, 'network')
  })
</script>

<style scoped>
.mentor-list-panel {
  grid-column: span 4;
}

.mentor-chat-panel {
  grid-column: span 8;
}

.resume-review-panel {
  grid-column: span 6;
}

.negotiation-panel {
  grid-column: span 6;
}

.mentor-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

.mentor-card {
  border: 1px solid #d8e2ef;
  border-radius: 14px;
  padding: 12px;
  background: #fff;
  cursor: pointer;
}

.mentor-card.active {
  border-color: #2e8bc0;
  background: #f0f9ff;
}

.mentor-card.unavailable {
  opacity: 0.6;
}

.mentor-card:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.mentor-avatar {
  font-size: 36px;
  text-align: center;
  margin-bottom: 8px;
}

.mentor-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 8px;
}

.mentor-info strong {
  font-size: 15px;
  color: #2e8bc0;
}

.mentor-info small {
  font-size: 12px;
  color: #5f6f86;
}

.mentor-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 8px;
}

.tag {
  padding: 2px 8px;
  background: #f0f5ff;
  border-radius: 999px;
  font-size: 11px;
  color: #1e4f9c;
}

.mentor-stats {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #5f6f86;
  margin-bottom: 8px;
}

.chat-container {
  display: flex;
  flex-direction: column;
  height: 500px;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chat-message {
  display: flex;
}

.chat-message.mentor {
  justify-content: flex-start;
}

.chat-message.user {
  justify-content: flex-end;
}

.bubble {
  max-width: 80%;
  padding: 10px 14px;
  border-radius: 12px;
  background: #f0f5ff;
}

.chat-message.user .bubble {
  background: #2e8bc0;
  color: #fff;
}

.bubble p {
  margin: 0;
  font-size: 14px;
  line-height: 1.4;
}

.bubble small {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  color: #888;
}

.chat-message.user .bubble small {
  color: #e0e0e0;
}

.chat-input {
  display: flex;
  gap: 8px;
  padding: 12px;
  border-top: 1px solid #d8e2ef;
}

.chat-input input {
  flex: 1;
  padding: 10px;
  border: 1px solid #d8e2ef;
  border-radius: 8px;
}

.empty-chat {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: #5f6f86;
}

.review-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.review-card {
  border: 1px solid #d8e2ef;
  border-radius: 14px;
  padding: 12px;
  background: #fff;
}

.review-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.review-header strong {
  color: #2e8bc0;
}

.review-header small {
  color: #5f6f86;
  font-size: 12px;
}

.rating {
  color: #ffc107;
  font-size: 14px;
}

.review-comment {
  margin: 0 0 6px;
  font-size: 13px;
  color: #4e6788;
}

.review-suggestion {
  margin: 0;
  font-size: 12px;
  color: #2e8bc0;
}

.empty-review {
  text-align: center;
  padding: 40px;
  color: #5f6f86;
}

.negotiation-start {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.negotiation-start select {
  padding: 10px;
  border: 1px solid #d8e2ef;
  border-radius: 8px;
}

.negotiation-rounds {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 12px;
}

.round-item {
  border: 1px solid #d8e2ef;
  border-radius: 10px;
  padding: 10px;
  background: #f9fbff;
}

.round-header strong {
  color: #2e8bc0;
}

.user-choice {
  margin: 4px 0;
  font-size: 13px;
  color: #4e6788;
}

.hr-response {
  margin: 4px 0 0;
  font-size: 13px;
  color: #2e8bc0;
  font-weight: 600;
}

.negotiation-choices {
  margin-top: 12px;
}

.choice-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.negotiation-complete {
  text-align: center;
  padding: 20px;
}

.negotiation-complete p {
  font-size: 18px;
  margin-bottom: 12px;
}

.empty-negotiation {
  text-align: center;
  padding: 40px;
  color: #5f6f86;
}

@media (max-width: 1200px) {
  .mentor-list-panel,
  .mentor-chat-panel,
  .resume-review-panel,
  .negotiation-panel {
    grid-column: span 12;
  }
}
</style>
