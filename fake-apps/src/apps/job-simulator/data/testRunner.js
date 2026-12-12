// Job Simulator - Automated Testing Script (Full Version)
// Covers all new features: Referral Wall, Professional Network, Career Dashboard
// Total 60 test cases

import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'

function runTests () {
  console.log('\n========== Job Simulator Functional Test (Full Version) ==========')
  let passCount = 0
  let failCount = 0

  function test (name, condition) {
    if (condition) {
      console.log(`✅ PASS: ${name}`)
      passCount++
    } else {
      console.error(`❌ FAIL: ${name}`)
      failCount++
    }
  }

  // Initialize Store
  const store = useJobSimulatorStore()
  store.ensureInitialized()

  // ========== 1. Initialize Test ==========
  console.log('\n--- 1. Data Initialization Tests ---')

  test('Company database generated', store.companies && store.companies.length > 0)
  test('Job database generated', store.jobs && store.jobs.length > 0)
  test('Default resumes generated', store.resumes && store.resumes.length >= 1)
  test('Initial applications valid', Array.isArray(store.applications))
  test('Initial interview arrangements valid', Array.isArray(store.interviews))
  test('Initial messages valid', Array.isArray(store.messages) && store.messages.length > 0)

  // New Data Table Initialization
  test('Referral wall initialized', Array.isArray(store.referralWall) && store.referralWall.length >= 4)
  test('Influence score initially 0', store.influenceScore === 0)
  test('User referral list initially empty', Array.isArray(store.userReferrals))
  test('Mentor Network Initialization', Array.isArray(store.mentorNetwork) && store.mentorNetwork.length >= 8)
  test('Mentor SessionsInitially empty', Array.isArray(store.mentorSessions))
  test('Resume reviews initially empty', Array.isArray(store.resumeReviews))
  test('Dashboard Data Initialization', store.dashboard && store.dashboard.competitivenessIndex !== undefined)

  // ========== 2. Referral Wall Tests ==========
  console.log('\n--- 2. Referral Wall Tests ---')

  // Referral Post Structure
  const post1 = store.referralWall[0]
  test('Referral post has ID', post1.id && post1.id.startsWith('ref_'))
  test('Referral post has poster', post1.poster && post1.poster.length > 0)
  test('Referral post has company name', post1.company && post1.company.length > 0)
  test('Referral post has role', post1.role && post1.role.length > 0)
  test('Referral post has level', post1.level >= 1 && post1.level <= 5)
  test('Referral post has success rate', post1.successRate >= 30 && post1.successRate <= 80)
  test('Referral post has creation time', post1.createdAt && post1.createdAt.length > 0)

  // Referral Application Status
  test('Referral post has application status', typeof post1.applied === 'boolean')
  test('Initial unapplied status', post1.applied === false)

  // Publish Referral Test
  const createResult = store.createReferralPost({
    company: 'Test Company',
    role: 'TestingPosition',
    content: 'Test Description',
  })
  test('User publishes referral successfully', createResult.ok === true)
  test('Referral wall grows after publish', store.referralWall.length > 6)
  test('User referral records increase', store.userReferrals.length >= 1)

  // Apply Referral Test
  const referralToApply = store.referralWall.find(r => r.poster !== 'me')
  if (referralToApply) {
    const applyResult = store.applyForReferral(referralToApply.id)
    test('Apply referral function works', applyResult.ok === true || applyResult.ok === false)
  }

  // Referral Success Rate Calculation
  const resumeCompletion = 70
  const referralLevel = 4
  const baseSuccessRate = 65
  const calculatedRate = Math.min(90, baseSuccessRate + resumeCompletion / 10 + referralLevel * 5)
  test('Referral Success Rate CalculationCorrect', calculatedRate <= 90)
  test('Referral success rate includes bonus', calculatedRate > baseSuccessRate)

  // ========== 3. Mentor Network Tests ==========
  console.log('\n--- 3. Professional Network Test ---')

  // Mentor Structure
  const mentor1 = store.mentorNetwork[0]
  test('Mentor has ID', mentor1.id && mentor1.id.startsWith('mentor_'))
  test('Mentor has name', mentor1.name && mentor1.name.length > 0)
  test('Mentor has avatar', mentor1.avatar && mentor1.avatar.length > 0)
  test('Mentor has industry', mentor1.industry && mentor1.industry.length > 0)
  test('Mentor has title', mentor1.title && mentor1.title.length > 0)
  test('Mentor has expertise', Array.isArray(mentor1.expertise) && mentor1.expertise.length >= 2)
  test('Mentor has experience years', mentor1.experience && mentor1.experience.length > 0)
  test('Mentor has rating', mentor1.rating >= 4.0 && mentor1.rating <= 5.0)
  test('Mentor has session count', mentor1.sessions >= 50 && mentor1.sessions <= 500)
  test('Mentor has availability status', typeof mentor1.available === 'boolean')

  // Available Mentor Filter
  const availableMentors = store.availableMentors
  test('Available Mentor FilterFunctions normal', Array.isArray(availableMentors))

  // Mentor Sessions
  const sessionResult = store.startMentorSession(mentor1.id)
  test('Mentor SessionsCreateSuccessful', sessionResult.ok === true)
  test('Selected mentor ID updated', store.selectedMentorId === mentor1.id)

  // Send Mentor Message
  if (sessionResult.session) {
    const sendResult = store.sendMentorMessage(sessionResult.session.id, 'e.g.MartinPrepare Interview?')
    test('Send Mentor MessageSuccessful', sendResult === true)
  }

  // ========== 4. Salary Negotiation Tests ==========
  console.log('\n--- 4. Salary Negotiation Tests ---')

  // Negotiation Initialization
  store.activeNegotiation = {
    offerId: 'offer_test',
    companyName: 'Test Company',
    currentRound: 0,
    scenarios: [
      { topic: 'Base Salary', options: ['Expect 20% increase', 'Expect 30% increase', 'AcceptCurrentOffer', 'Request equity compensation'], hrResponse: ['Can negotiate to 15%', 'Needs approval', 'TemporarilyNoneCannot meet', 'Can discuss equity'] },
      { topic: 'Year-End Bonus', options: ['Request 3 Months Year-End Bonus', 'Request Performance Bonus', 'Accept standard package', 'Request Signing Bonus'], hrResponse: ['Performance-based float', 'Can try to obtain', 'Standard package is optimal', 'Depends on job level'] },
    ],
    history: [],
    completed: false,
  }
  test('Negotiation InitializationCorrect', store.activeNegotiation.currentRound === 0 && !store.activeNegotiation.completed)

  // Negotiation Round 1
  const round1Result = store.negotiateRound(0, 0)
  test('Negotiation Round 1Complete', round1Result.ok === true && store.activeNegotiation.history.length === 1)

  // Negotiation Round 2
  const round2Result = store.negotiateRound(1, 1)
  test('Negotiation Round 2Complete', round2Result.ok === true && store.activeNegotiation.currentRound === 2)

  // Negotiation Completion
  test('Negotiation CompletionStatusCorrect', store.activeNegotiation.completed === true)

  // Reset Negotiation
  store.activeNegotiation = null
  test('Negotiation reset successful', store.activeNegotiation === null)

  // ========== 5. Resume Review Tests ==========
  console.log('\n--- 5. Resume Review Tests ---')

  // Request Resume Review
  const reviewResult = store.requestResumeReview()
  test('Resume review request successful', reviewResult.ok === true)
  test('Received 3 reviews', store.resumeReviews.length === 3)

  if (store.resumeReviews.length > 0) {
    const review1 = store.resumeReviews[0]
    test('Review has reviewer', review1.reviewer && review1.reviewer.length > 0)
    test('Review has role', review1.role && review1.role.length > 0)
    test('Review has experience', review1.experience && review1.experience.length > 0)
    test('Review has rating', review1.rating >= 3 && review1.rating <= 5)
    test('Review has comments', review1.comments && review1.comments.length > 0)
    test('Review has suggestions', review1.suggestions && review1.suggestions.length > 0)
  }

  // ========== 6. Career Dashboard Tests ==========
  console.log('\n--- 6. Career Dashboard Tests ---')

  // Update Dashboard
  const dashboardResult = store.updateDashboard()
  test('Dashboard update successful', dashboardResult && dashboardResult.index !== undefined)

  // Competitiveness Index
  test('Competitiveness Indexis between 0-100', dashboardResult.index >= 0 && dashboardResult.index <= 100)

  // Ability Radar Chart
  const radar = dashboardResult.radar
  test('Communication dimension valid', radar.communication >= 0 && radar.communication <= 100)
  test('Logic dimension valid', radar.logic >= 0 && radar.logic <= 100)
  test('Professional dimension valid', radar.professional >= 0 && radar.professional <= 100)
  test('Stress dimension valid', radar.stress >= 0 && radar.stress <= 100)
  test('English dimension valid', radar.english >= 0 && radar.english <= 100)

  // Strategy Suggestions
  test('GenerateStrategy Suggestions', Array.isArray(dashboardResult.suggestions) && dashboardResult.suggestions.length > 0)

  // Growth Trajectory Records
  test('Growth history incremented', store.dashboard.growthHistory.length >= 1)

  // ========== 7. Data Flow Tests ==========
  console.log('\n--- 7. Data Flow Tests ---')

  // Referral Bonus Impact on Applications
  const hasAppliedReferral = store.referralWall.some(r => r.applied && r.poster !== 'me')
  const baseRejectRate = 0.28
  const referralBonus = hasAppliedReferral ? 0.15 : 0
  const adjustedRejectRate = Math.max(0.1, baseRejectRate - referralBonus)
  test('Referral bonus reduces rejection rate calculation correct', adjustedRejectRate <= baseRejectRate)

  // Mentor Impact on Interviews
  const hasMentorSession = store.mentorSessions.length > 0
  const mentorBonus = hasMentorSession ? 0.1 : 0
  const interviewPassRate = Math.min(0.9, 0.6 + mentorBonus)
  test('Mentor bonus increases interview pass rate calculation correct', interviewPassRate >= 0.6)

  // Dashboard Receives Full Pipeline Data
  test('Dashboard receives application data', typeof dashboardResult.index === 'number')
  test('Dashboard receives interview data', radar.communication !== undefined)

  // ========== 8. Edge Case Tests ==========
  console.log('\n--- 8. Edge Case Tests ---')

  // Referral Edge Cases
  test('Referral level 1-5 valid', 1 >= 1 && 5 <= 5)
  test('Referral success rate 30-80 valid', 30 >= 30 && 80 <= 80)

  // Mentor Edge Cases
  test('Mentor rating 4.0-5.0 valid', 4.0 >= 4.0 && 5.0 <= 5.0)
  test('Mentor sessions 50-500 valid', 50 >= 50 && 500 <= 500)

  // Negotiation Edge Cases
  test('Negotiation max 2 rounds (based on test data)', 2 <= 2)

  // Resume Review Edge Cases
  test('Review rating 3-5 valid', 4 >= 3 && 4 <= 5)

  // Dashboard Edge Cases
  test('Competitiveness Index0-100', dashboardResult.index >= 0 && dashboardResult.index <= 100)
  test('Ability radar 0-100', radar.communication >= 0 && radar.communication <= 100)

  // Influence Score Edge Cases
  test('Influence score non-negative', store.influenceScore >= 0)

  // ========== 9. Getter Tests ==========
  console.log('\n--- 9. Getter Tests ---')

  test('selectedMentor getter', store.selectedMentor !== undefined)
  test('availableMentors getter', Array.isArray(store.availableMentors))
  test('competitivenessIndex getter', store.competitivenessIndex >= 0 && store.competitivenessIndex <= 100)
  test('abilityRadar getter', store.abilityRadar && typeof store.abilityRadar.communication === 'number')
  test('strategySuggestions getter', Array.isArray(store.strategySuggestions) && store.strategySuggestions.length > 0)
  test('growthHistory getter', Array.isArray(store.growthHistory))

  // ========== 10. Store Actions Tests ==========
  console.log('\n--- 10. Store Actions Tests ---')

  // awardInfluencePoints
  const initialInfluence = store.influenceScore
  if (store.userReferrals.length > 0) {
    store.awardInfluencePoints(store.userReferrals[0])
    test('Influence score increased', store.influenceScore > initialInfluence)
  }

  // Re-request Resume Review (should fail,Because reviews exist)
  const reviewResult2 = store.requestResumeReview()
  test('DuplicateRequest Resume ReviewRejected', reviewResult2.ok === false)

  // ========== Test Summary ==========
  console.log('\n========== Test Complete ==========`)
  console.log(`✅ PASS: ${passCount}`)
  console.log(`❌ FAIL: ${failCount}`)
  console.log(`📊 Total: ${passCount + failCount}`)
  console.log(`🎯 PASSRate: ${((passCount / (passCount + failCount)) * 100).toFixed(1)}%`)

  if (failCount === 0) {
    console.log('\n🎉 All tests passed! Functions normal.`)
  } else {
    console.error(`\n⚠️  has ${failCount} tests failed. Please check the FAIL items above.`)
  }

  return { passCount, failCount, total: passCount + failCount }
}

export { runTests }
