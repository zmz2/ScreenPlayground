import { faker } from '@faker-js/faker'

const STATUS_POOL = ['Online', 'Busy', 'Away', 'Do Not Disturb', 'Offline']
const EMOJI_POOL = ['😊', '🔥', '🤔', '👍', '🎉', '💡', '📌', '✅']
const SCENARIOS = [
  { topic: 'Version Iteration', deliverable: 'Test Build', risk: 'Two interfaces pending integration' },
  { topic: 'Requirements Clarification', deliverable: 'Interaction Draft', risk: 'Business rules changed' },
  { topic: 'Production Bug', deliverable: 'Patch', risk: 'Unstable reproduction conditions' },
  { topic: 'Weekly Report', deliverable: 'Key Results List', risk: 'Materials not yet collected' },
  { topic: 'Design Review', deliverable: 'PPT', risk: 'Data standards not unified' },
  { topic: 'Marketing Campaign', deliverable: 'Promo Materials', risk: 'Budget approval slow' },
  { topic: 'New Hire Onboarding', deliverable: 'Training Materials', risk: 'Equipment not yet received' },
  { topic: 'Vendor Comparison', deliverable: 'Quote Sheet', risk: 'Delivery date uncertain' },
  { topic: 'Safety Drill', deliverable: 'Review Report', risk: 'Drill script incomplete' },
  { topic: 'Release Review', deliverable: 'Release Form', risk: ' contingency plan needs supplement' },
  { topic: 'Performance Optimization', deliverable: 'Load Test Report', risk: 'QPS fluctuation high' },
  { topic: 'Data Sync', deliverable: 'Migration Plan', risk: 'Latency in pipeline' },
  { topic: 'Privacy Compliance', deliverable: 'Self-check List', risk: 'Approval materials missing' },
  { topic: 'Client Renewal', deliverable: 'Quote Plan', risk: 'Price sensitive' },
  { topic: 'Team Meeting', deliverable: 'Agenda List', risk: 'Attendee schedule conflict' },
  { topic: 'Budget Review', deliverable: 'Cost Report', risk: 'Expense categorization unclear' },
  { topic: 'Office Selection', deliverable: 'Location Options', risk: 'Property terms complex' },
  { topic: 'Recruiting Progress', deliverable: 'Candidate List', risk: 'Key position gaps large' },
  { topic: 'Holiday Schedule', deliverable: 'Duty Roster', risk: 'Coverage insufficient' },
  { topic: 'Training Feedback', deliverable: 'Satisfaction Survey', risk: 'Low participation' },
  { topic: 'Data Dashboard', deliverable: 'Monitoring Charts', risk: 'Metric definition disputed' },
  { topic: 'Partnership Discussion', deliverable: 'Initial Proposal', risk: 'Contract terms pending' },
  { topic: 'Data Migration', deliverable: 'Migration Script', risk: 'Window limited' },
  { topic: 'A/B Test', deliverable: 'Test Design', risk: 'Data deviation' },
  { topic: 'Event Review', deliverable: 'Closing Report', risk: 'Materials missing' },
  { topic: 'Inspection Tour', deliverable: 'Inspection List', risk: 'Node alerts not closed' },
  { topic: 'Metric Definition', deliverable: 'Spec Document', risk: 'Team understanding inconsistent' },
  { topic: 'Tracking Audit', deliverable: 'Event Table', risk: 'Missing tracking affects data' },
  { topic: 'Load Testing', deliverable: 'Test Script', risk: 'Resources insufficient' },
  { topic: 'Internationalization', deliverable: 'Language Pack', risk: 'Translation delay' },
  { topic: 'Security Scan', deliverable: 'Vulnerability List', risk: 'High severity unfixed' },
  { topic: 'Log Collection', deliverable: 'Collection Plan', risk: 'Cost over budget' },
  { topic: 'Graphic Design', deliverable: 'Main Visual', risk: 'Brand guidelines not aligned' },
  { topic: 'Video Editing', deliverable: 'Initial Cut', risk: 'Original audio missing' },
  { topic: 'Efficiency Improvement', deliverable: 'SOP Document', risk: 'Slow implementation' },
  { topic: 'AI Pilot', deliverable: 'Demo', risk: 'Results unstable' },
  { topic: 'Customer Service Training', deliverable: 'QA Set', risk: 'Coverage insufficient' },
  { topic: 'API Gateway', deliverable: 'Routing Policy', risk: 'Peak rate limiting unchecked' },
  { topic: 'Config Management', deliverable: 'Config Center Migration', risk: 'Gradual rollout plan missing' },
  { topic: 'Report Requirement', deliverable: 'Data Model', risk: 'Field definition disputed' },
  { topic: 'Procurement Process', deliverable: 'Comparison Table', risk: 'Vendor qualification insufficient' },
  { topic: 'Incentive Policy', deliverable: 'Bonus Plan', risk: 'Fairness dispute' },
  { topic: 'OKR Review', deliverable: 'Review Notes', risk: 'KR evidence insufficient' },
  { topic: 'Annual Planning', deliverable: 'Roadmap', risk: 'Staffing gap' },
  { topic: 'Code Standards', deliverable: 'Guidelines Manual', risk: 'Implementation check missing' },
  { topic: 'Weekend Trip', deliverable: 'Itinerary', risk: 'Hotel may be fully booked' },
  { topic: 'Parent-Child Activity', deliverable: 'Registration Form', risk: 'Schedule conflict' },
  { topic: 'Family Dinner', deliverable: 'Menu', risk: 'Restaurant queue long' },
  { topic: 'Classmate Reunion', deliverable: 'Group Photo', risk: 'Cannot gather everyone' },
  { topic: 'Wedding Planning', deliverable: 'Guest List', risk: 'Budget overrun' },
  { topic: 'Graduation Trip', deliverable: 'Route Plan', risk: 'Attraction too popular' },
  { topic: 'Ski Trip', deliverable: 'Gear List', risk: 'Lift tickets sold out' },
  { topic: 'Camping Weekend', deliverable: 'Camping List', risk: 'Weather change' },
  { topic: 'Hiking Route', deliverable: 'Route Guide', risk: 'Few rest stops' },
  { topic: 'Gaming Session', deliverable: 'Game Room Code', risk: 'Teammates may bail' },
  { topic: 'Movie Plan', deliverable: 'Movie Tickets', risk: 'Show sold out' },
  { topic: 'Sports Cheering', deliverable: 'Cheering Props', risk: 'Tickets too expensive' },
  { topic: 'Book Club', deliverable: 'Reading List', risk: 'Everyone schedule conflict' },
  { topic: 'New Phone Purchase', deliverable: 'Model Comparison', risk: 'Stock tight' },
  { topic: 'PC Build', deliverable: 'Parts List', risk: 'Compatibility uncertain' },
  { topic: 'Appliance Replacement', deliverable: 'Shopping List', risk: 'Long delivery cycle' },
  { topic: 'Fresh Food Shopping', deliverable: 'Ingredient List', risk: 'Often out of stock' },
  { topic: 'Pet Checkup', deliverable: 'Appointment Form', risk: 'Doctor schedule full' },
  { topic: 'Gym Check-in', deliverable: 'Training Plan', risk: 'Hard to stay consistent' },
  { topic: 'Driving School', deliverable: 'Subject Schedule', risk: 'Instructor booking long' },
  { topic: 'Teacher Home Visit', deliverable: 'Feedback Form', risk: 'Schedule coordination difficult' },
  { topic: 'Hobby Class', deliverable: 'Class Schedule', risk: 'Child not interested' },
  { topic: 'Grad School Planning', deliverable: 'Study Outline', risk: 'Behind schedule' },
  { topic: 'Online Shopping Comparison', deliverable: 'Shopping Cart', risk: 'Coupon expired' },
  { topic: 'Holiday Gift', deliverable: 'Gift List', risk: 'Logistics delay' },
  { topic: 'Inter-city Trip', deliverable: 'Flight/Hotel Booking', risk: 'Flight delay' },
  { topic: 'B&B Booking', deliverable: 'Check-in Confirmation', risk: 'Host not confirmed' },
  { topic: 'Road Trip', deliverable: 'Navigation Points', risk: 'Road conditions unknown' },
  { topic: 'Concert', deliverable: 'Tickets', risk: 'Hard to get tickets' },
  { topic: 'Board Game Night', deliverable: 'Rules Explanation', risk: 'Not enough people' },
  { topic: 'Night Running Group', deliverable: 'Meeting Point', risk: 'Rainy weather' },
  { topic: 'Coffee Shop Hunt', deliverable: 'Shop List', risk: 'Too crowded, no seats' },
  { topic: 'Figure Pre-order', deliverable: 'Release Info', risk: 'Limited rush' },
  { topic: 'Home Organization', deliverable: 'Plan Drawing', risk: 'Supplies out of stock' },
  { topic: 'Children\'s Day Activity', deliverable: 'Gift List', risk: 'Child picky' },
  { topic: 'Foodie Check-in', deliverable: 'Restaurant List', risk: 'Queue too long' },
  { topic: 'Travel Visa', deliverable: 'Document Package', risk: 'Long review time' },
  { topic: 'Language Class', deliverable: 'Class Time', risk: 'Teacher schedule change' },
  { topic: 'Club Activity', deliverable: 'Duty Schedule', risk: 'Volunteers lacking' },
  { topic: 'Volunteer Teaching Prep', deliverable: 'Supply List', risk: 'Transportation inconvenient' },
  { topic: 'Photography Session', deliverable: 'Shooting Plan', risk: 'Weather unstable' },
  { topic: 'Renovation Discussion', deliverable: 'Design Draft', risk: 'Delay in timeline' },
  { topic: 'Kid\'s Homework', deliverable: 'Tutoring Plan', risk: 'Cannot focus' },
  { topic: 'Attendance Issue', deliverable: 'Leave Form', risk: 'Slow approval' },
  { topic: 'Second-hand Trade', deliverable: 'Listing Info', risk: 'Buyers haggle' },
  { topic: 'Frisbee Session', deliverable: 'Venue Booking', risk: 'Cancelled if rainy' },
  { topic: 'E-sports Tournament', deliverable: 'Tactics Book', risk: 'Opponent unknown' },
  { topic: 'Band Rehearsal', deliverable: 'Setlist', risk: 'Drummer absent' },
  { topic: 'Dance Class', deliverable: 'Dance Video', risk: 'Cannot remember rhythm' },
]

const OPENERS_WORK = [
  'Hey, are you free? Want to sync on {topic}, need to align by {deadline}.',
  'Can you spare some time to discuss {topic}? I have a few questions.',
  'There are new developments on {topic}, want to hear your thoughts.',
  'Just finished a meeting, {topic} has updates. Are you free to chat?',
  'I revised the {topic} proposal, can you check if it\'s feasible?',
  'This week {topic} needs to wrap up, want to quickly align our thinking.',
  '{topic} review feedback is out, want to go through it with you.',
  'There\'s a {topic} risk that needs your judgment.',
  '{topic} demo is ready, I\'ll send you the trial link later.',
  'The boss asked about {topic} progress, can you help me add a few points.',
]

const OPENERS_LIFE = [
  'Let\'s chat about {topic} this weekend, and decide on a place to eat?',
  'Want to discuss {topic} with you, also check if there are any coupons.',
  'Family asked about {topic}, I need some reference advice.',
  'Buying something related to {topic}, any recommendations?',
  'Want to hear your experience on {topic}, also set a time.',
  'Want to plan {topic} together? Also grab a meal?',
  'Been looking at {topic} lately, any experience or pitfalls to avoid?',
  'Want to align on {topic} arrangements, make sure there\'s no conflict.',
  'Free? Want to plan {topic} route and budget.',
  'Chat about {topic} after work Friday, also pick a location.',
]

const FOLLOWUPS_WORK = [
  'Currently {deliverable} is {progress}% complete. The risk is {risk}.',
  'Core blockage is {risk}, expected to resolve before {deadline}.',
  'I split {deliverable} into several milestones for easier tracking.',
  'Interface team feedback on {risk}. I\'ll prepare a fallback plan.',
  '{deliverable} details are complete, I\'ll send you the link.',
  'PR submitted, waiting for CodeReview to merge.',
  'I redesigned the table structure, avoiding the {risk} issue.',
  'I re-estimated the schedule, may need to cut scope if manpower tight.',
  'I added test cases to the library, coverage improved.',
  '{deliverable} still needs acceptance criteria, I\'ll add it tonight.',
]

const FOLLOWUPS_LIFE = [
  'I checked several stores, {deliverable} prices are similar.',
  'Read several guides, I marked the {topic} routes.',
  'Confirmed with family, {deadline} works fine.',
  '{deliverable} based on classmate suggestions, seems more reliable.',
  'I collected coupons for {topic}, will send them later.',
  'I added several alternatives to the route, in case of {risk}.',
  '{deliverable} draft is ready, check if adjustments needed.',
  'Time slots are reserved, to avoid conflicts with other plans.',
  'I broke down the budget, easier to adjust.',
  '{deliverable} is in the document, syncing anytime.',
]

const SUPPORTS_WORK = [
  'Need me to pull resources?',
  'Is there anything I can help push forward?',
  'If urgent, I can step in first.',
  'Should we schedule a meeting to go through {risk}?',
  'I\'ll ask other teams if there are reusable components.',
  'Should we sync with the boss to help with decision?',
  'I can write a risk statement for easier communication.',
  'Can we do a gradual rollout first to reduce impact?',
  'I\'ll organize some materials for you, easier to share externally.',
  'Should we split the requirement into two phases, launch core first?',
]

const SUPPORTS_LIFE = [
  'I\'ll check nearby for suitable venues.',
  'I\'ll ask the classmate group, see who has experience.',
  'I can take things over on my way.',
  'Want to order a ride?',
  'I have membership, {deliverable} can be discounted.',
  'Need help with ticket rush or queuing?',
  'I can look after the kids, you arrange stuff with peace of mind.',
  'Want to invite family together?',
  'I\'ll check your calendar, avoid double booking.',
  'I\'ll see if there\'s carpooling, save on gas.',
]

const WRAPS_WORK = [
  'Meeting location set at {location}, I\'ll invite relevant people.',
  'I\'ll send a sync email listing the to-dos.',
  'Let\'s schedule a retrospective to avoid similar issues next time.',
  'I\'ll document the conclusions for future reference.',
  'I\'ll add a kanban card to track, update status anytime.',
  'I\'ll sync this conclusion in my daily report.',
  'I\'ll send meeting notes tonight for confirmation.',
  'I\'ll create a subgroup in the chat for focused discussion.',
  'I\'ll update this milestone in OKR.',
  'I\'ll add an FAQ to reduce repetitive questions.',
]

const WRAPS_LIFE = [
  'I\'ll send you the store link later for easy ordering.',
  'I\'ll send the route to the group tomorrow, everyone can preview.',
  'I\'ll organize the discounts, will post them shortly.',
  'Let\'s chat more in detail on the weekend, decide on site.',
  'I\'ll send a calendar invite, don\'t forget the time.',
  'I\'ll create a small group for everyone to choose together.',
  'I\'ll confirm the meeting point later for easier navigation.',
  'I\'ll send you restaurant options, see which one works.',
  'I\'ll mark alternative routes in the itinerary to avoid traffic.',
  'Remember to keep the receipt after shopping for reimbursement/warranty.',
]

const LIFE_KEYWORDS = [
  'Trip',
  'Parent-Child',
  'Family',
  'Dinner',
  'Classmate',
  'Wedding',
  'Travel',
  'Ski',
  'Camping',
  'Hiking',
  'Gaming',
  'Movie',
  'Sports',
  'Reading',
  'Purchase',
  'PC Build',
  'Appliance',
  'Fresh Food',
  'Pet',
  'Gym',
  'Driving',
  'Teacher',
  'Hobby Class',
  'Grad School',
  'Online Shopping',
  'Gift',
  'Trip',
  'B&B',
  'Road Trip',
  'Concert',
  'Board Game',
  'Night Run',
  'Cafe Hunt',
  'Figure',
  'Organization',
  'Children\'s Day',
  'Food',
  'Visa',
  'Club',
  'Volunteer Teaching',
  'Photography',
  'Renovation',
  'Homework',
  'Attendance',
  'Second-hand',
  'Frisbee',
  'E-sports',
  'Band',
  'Dance',
]

const SESSION_PREFIXES = ['Today Messages', 'Evening Messages', 'Collab Messages', 'Follow-up Messages', 'Contact List']
const SESSION_TONES = ['Misty Blue', 'Sea Salt', 'Golden', 'Ink Gray', 'Coral']

function isLifeTopic (scenario) {
  return LIFE_KEYWORDS.some(keyword => scenario.topic.includes(keyword))
}

function createScenarioPool (count) {
  const pool = [...SCENARIOS]
  while (pool.length < count) {
    const topic = `${faker.company.buzzPhrase()} Plan`
    const deliverable = faker.helpers.arrayElement([
      'External Email',
      'Pilot Package',
      'Sync Draft',
      'Proposal PPT',
      'Technical Design',
      'Risk Statement',
      'Product Manual',
      'Route Guide',
      'Shopping List',
      'Restaurant List',
      'Event Agreement',
    ])
    const risk = faker.helpers.arrayElement([
      'Dependencies not ready',
      'Data standards disputed',
      'Verification environment unstable',
      'External party slow to respond',
      'Acceptance criteria undefined',
      'Time pressure',
      'Insufficient stock',
      'Queue too long',
      'Bad weather',
      'Traffic congestion',
    ])
    pool.push({
      topic,
      deliverable,
      risk,
    })
  }
  return faker.helpers.shuffle(pool)
}

function pickStatus () {
  return faker.helpers.arrayElement(STATUS_POOL)
}

function pickEmoji () {
  return faker.helpers.arrayElement(EMOJI_POOL)
}

function buildContact () {
  const fullName = faker.person.fullName()
  const city = faker.location.city()
  return {
    id: faker.string.uuid(),
    name: fullName,
    alias: faker.internet.username({ firstName: fullName.split(' ')[0] }),
    avatar: faker.image.avatar(),
    city,
    company: faker.company.name(),
    title: faker.person.jobTitle(),
    status: pickStatus(),
    signature: faker.lorem.sentence(),
    lastOnlineAt: faker.date.recent({ days: 3 }).toISOString(),
  }
}

function buildScenario () {
  const base = faker.helpers.arrayElement(SCENARIOS)
  const deadlineHour = faker.helpers.arrayElement(['16:00', '18:30', '21:00', '22:00'])
  return {
    topic: base.topic,
    deliverable: base.deliverable,
    deadline: `Today ${deadlineHour}`,
    meetingTime: `${faker.date.recent({ days: 1 }).getHours()}:30`,
    nextStep: faker.helpers.arrayElement(['Send proposal to review group', 'Update Jira status', 'Schedule sync meeting', 'Add test cases']),
    risk: base.risk,
    location: faker.helpers.arrayElement(['7F Conference Room', 'Online Tencent Meeting', 'Pantry', 'Nearby Cafe']),
    progress: faker.number.int({ min: 45, max: 95 }),
  }
}

function renderTemplate (template, scenario, contact) {
  return template
    .replace(/\{topic\}/g, scenario.topic)
    .replace(/\{deliverable\}/g, scenario.deliverable)
    .replace(/\{deadline\}/g, scenario.deadline)
    .replace(/\{meetingTime\}/g, scenario.meetingTime)
    .replace(/\{nextStep\}/g, scenario.nextStep)
    .replace(/\{risk\}/g, scenario.risk)
    .replace(/\{location\}/g, scenario.location)
    .replace(/\{progress\}/g, `${scenario.progress}%`)
    .replace(/\{city\}/g, contact.city)
    .replace(/\{contact\}/g, contact.name)
}

function buildThread (contact, scenario) {
  const life = isLifeTopic(scenario)
  const open = renderTemplate(
    faker.helpers.arrayElement(life ? OPENERS_LIFE : OPENERS_WORK),
    scenario,
    contact,
  )
  const follow = renderTemplate(
    faker.helpers.arrayElement(life ? FOLLOWUPS_LIFE : FOLLOWUPS_WORK),
    scenario,
    contact,
  )
  const support = renderTemplate(
    faker.helpers.arrayElement(life ? SUPPORTS_LIFE : SUPPORTS_WORK),
    scenario,
    contact,
  )
  const wrap = renderTemplate(
    faker.helpers.arrayElement(life ? WRAPS_LIFE : WRAPS_WORK),
    scenario,
    contact,
  )

  const skeleton = [
    { sender: 'contact', text: open },
    { sender: 'me', text: follow },
    { sender: 'contact', text: support },
    {
      sender: 'me',
      text: life
        ? `Let me organize {deliverable} and list all the optional times.`
        : `I\'ll gather testing and design first, update you before ${scenario.meetingTime}.`,
    },
    { sender: 'contact', text: wrap },
    {
      sender: 'me',
      text: life
        ? `I\'ve written the route, budget and alternatives in the document, will send shortly.`
        : `I\'ll send meeting notes and next steps ${scenario.nextStep} to the group in the evening.`,
    },
    {
      sender: 'contact',
      text: life
        ? `Thanks! Also send me the location.`
        : `Great work, remember to include the product team, don\'t miss requirements.`,
    },
    {
      sender: 'me',
      text: life
        ? `Sure, I\'ll add the route and list together.`
        : `Also, I\'ll add the company logo to the {deliverable} cover.`,
    },
  ]

  const extraPoolWork = [
    { sender: 'contact', text: `Want to meet near {city} for lunch?` },
    { sender: 'me', text: `Sure, let\'s discuss the {topic} risk mitigation plan.` },
    { sender: 'contact', text: `I checked the data last night, user feedback focuses on step 2.` },
    { sender: 'me', text: `I\'ll optimize the guidance text and add a tracking point.` },
    { sender: 'contact', text: `Got it, great work ${pickEmoji()}` },
    { sender: 'contact', text: `I\'m working on the FAQ, should have it this afternoon.` },
    { sender: 'me', text: `I\'ll add a demo link, check the interaction details.` },
    { sender: 'contact', text: `Can you also prepare the English version?` },
    { sender: 'me', text: `OK, I\'ll hand the copy to the localization team.` },
    { sender: 'contact', text: `I\'ll send you the latest requirement priority list later.` },
  ]

  const extraPoolLife = [
    { sender: 'contact', text: `Want to go shopping in {city} this weekend? Also get {deliverable} done.` },
    { sender: 'me', text: `Sure, let me find the coupons, {deliverable} will be cheaper.` },
    { sender: 'contact', text: `I checked several stores, afraid the queue is too long, let\'s book a time.` },
    { sender: 'me', text: `If {risk}, we can change route or pick another place.` },
    { sender: 'contact', text: `Family asked if there\'s an update on {topic}.` },
    { sender: 'me', text: `I\'ll post the route, see if any attractions are missed.` },
    { sender: 'contact', text: `Kid is tired after class, {deliverable} might need to reschedule.` },
    { sender: 'me', text: `No problem, I\'ll adjust the schedule, leave rest time.` },
    { sender: 'contact', text: `Let\'s grab some snacks on the way, good for energy.` },
    { sender: 'me', text: `Sure, I\'ll send the shopping list for you to check.` },
  ]

  const extras = faker.helpers.arrayElements(
    isLifeTopic(scenario) ? extraPoolLife : extraPoolWork,
    faker.number.int({ min: 3, max: 6 }),
  )
  return skeleton.concat(extras)
}

function buildConversationSearchText (conversation) {
  return [
    conversation.contact?.name,
    conversation.contact?.alias,
    conversation.contact?.signature,
    conversation.topic,
    conversation.context?.deliverable,
    conversation.contact?.company,
    conversation.contact?.title,
    ...(conversation.messages || []).map(message => message.content),
  ]
    .join(' ')
    .toLowerCase()
}

function buildConversation (contact, scenario) {
  const thread = buildThread(contact, scenario)
  const startAt
    = faker.date.recent({ days: 2 }).getTime()
      - faker.number.int({ min: 20, max: 60 }) * 60 * 1000

  let cursor = startAt
  const messages = thread.map(item => {
    cursor += faker.number.int({ min: 4, max: 28 }) * 60 * 1000
    return {
      id: faker.string.nanoid(10),
      sender: item.sender,
      content: renderTemplate(item.text, scenario, contact),
      timestamp: new Date(cursor).toISOString(),
      type: 'text',
      status: item.sender === 'me' ? 'read' : 'sent',
      favorite: false,
    }
  })

  const lastMessage = messages.at(-1)
  let unreadCount = faker.datatype.boolean({ probability: 0.35 })
    ? faker.number.int({ min: 1, max: 3 })
    : 0

  if (unreadCount && lastMessage.sender !== 'contact') {
    cursor += faker.number.int({ min: 2, max: 8 }) * 60 * 1000
    const extra = {
      id: faker.string.nanoid(10),
      sender: 'contact',
      content: `Just thought, {topic} might be affected by {risk}, should we prepare an alternative?`,
      timestamp: new Date(cursor).toISOString(),
      type: 'text',
      status: 'sent',
      favorite: false,
    }
    extra.content = renderTemplate(extra.content, scenario, contact)
    messages.push(extra)
  }

  const finalMessage = messages.at(-1)
  unreadCount = unreadCount ? Math.min(unreadCount, messages.length) : 0
  const pinned = faker.datatype.boolean({ probability: 0.05 })

  const conversation = {
    id: contact.id,
    contactId: contact.id,
    contact,
    messages,
    lastMessage: finalMessage.content,
    lastMessageAt: finalMessage.timestamp,
    unreadCount,
    pinned,
    specialCare: false,
    blocked: false,
    topic: scenario.topic,
    context: scenario,
    searchText: '',
    background: 'default',
    fontSize: 'medium',
  }
  conversation.searchText = buildConversationSearchText(conversation)
  return conversation
}

export function generateChatDataset () {
  faker.seed(Date.now())
  const contactCount = faker.number.int({ min: 22, max: 36 })
  const scenarioPool = createScenarioPool(contactCount + 20)
  const contacts = Array.from({ length: contactCount }, () => buildContact())
  const conversations = contacts.map((contact, index) =>
    buildConversation(contact, scenarioPool[index % scenarioPool.length]),
  )
  // Ensure at most 3 pinned
  const pinnedConversations = faker.helpers.arrayElements(conversations, Math.min(3, conversations.length))
  for (const conv of conversations) {
    conv.pinned = false
  }
  for (const conv of pinnedConversations) {
    conv.pinned = true
  }

  const unread = conversations.filter(item => Number(item.unreadCount || 0) > 0)
  for (const conversation of conversations.filter(item => Number(item.unreadCount || 0) === 0).slice(0, Math.max(0, 3 - unread.length))) {
    const last = conversation.messages.at(-1)
    if (last?.sender !== 'contact') {
      const timestamp = new Date(new Date(last?.timestamp || Date.now()).getTime() + 60_000).toISOString()
      const followUp = {
        id: faker.string.nanoid(10),
        sender: 'contact',
        content: 'Following up on the latest plan when you have a moment.',
        timestamp,
        type: 'text',
        status: 'sent',
        favorite: false,
      }
      conversation.messages.push(followUp)
      conversation.lastMessage = followUp.content
      conversation.lastMessageAt = followUp.timestamp
    }
    conversation.unreadCount = Math.min(3, Math.max(1, 3 - unread.length))
    conversation.searchText = buildConversationSearchText(conversation)
    unread.push(conversation)
  }

  const meetingThreads = conversations.filter(item => (
    item.messages.some(message => String(message.content || '').toLowerCase().includes('meeting'))
  ))
  for (const conversation of conversations.filter(item => !meetingThreads.includes(item)).slice(0, Math.max(0, 2 - meetingThreads.length))) {
    conversation.messages[0].content = `${conversation.messages[0].content} Meeting follow-up is pending.`
    conversation.searchText = buildConversationSearchText(conversation)
    meetingThreads.push(conversation)
  }

  const moments = Array.from({ length: 18 }).map(() => {
    const author = faker.helpers.arrayElement(contacts)
    const photos = faker.helpers
      .arrayElements(Array.from({ length: 8 }).map((_, idx) => ({
        url: faker.image.urlLoremFlickr({ category: 'city', width: 360, height: 360 }),
        id: faker.string.nanoid(8) + idx,
      })), faker.number.int({ min: 0, max: 3 }))

    return {
      id: faker.string.uuid(),
      author,
      content: faker.lorem.sentences({ min: 1, max: 2 }),
      photos,
      likes: faker.helpers.arrayElements(contacts, faker.number.int({ min: 2, max: 6 })).map(c => c.name),
      comments: faker.helpers.arrayElements(contacts, faker.number.int({ min: 1, max: 3 })).map(c => ({
        id: faker.string.nanoid(8),
        author: c.name,
        content: faker.lorem.sentence(),
      })),
      createdAt: faker.date.recent({ days: 3 }).toISOString(),
    }
  })

  const officialAccounts = Array.from({ length: 12 }).map(() => {
    const name = faker.company.name()
    const articleCount = faker.number.int({ min: 1, max: 3 })
    return {
      id: faker.string.uuid(),
      name,
      desc: faker.company.catchPhrase(),
      avatar: faker.image.avatar(),
      latestArticles: Array.from({ length: articleCount }).map(() => ({
        id: faker.string.nanoid(8),
        title: faker.commerce.productName(),
        summary: faker.commerce.productDescription(),
        cover: faker.image.urlLoremFlickr({ category: 'business', width: 480, height: 320 }),
        publishedAt: faker.date.recent({ days: 10 }).toISOString(),
      })),
    }
  })

  const miniPrograms = Array.from({ length: 12 }).map(() => ({
    id: faker.string.nanoid(8),
    name: `${faker.company.name()} Mini Program`,
    icon: `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(faker.company.buzzNoun())}`,
    desc: faker.company.buzzPhrase(),
    category: faker.helpers.arrayElement(['Tools', 'Travel', 'Lifestyle', 'Productivity', 'Gaming']),
  }))

  const busiest = conversations.reduce((best, item) => {
    if (!best) {
      return item
    }
    const currentScore = (item.unreadCount || 0) * 2 + (item.pinned ? 3 : 0) + (item.specialCare ? 2 : 0)
    const bestScore = (best.unreadCount || 0) * 2 + (best.pinned ? 3 : 0) + (best.specialCare ? 2 : 0)
    return currentScore > bestScore ? item : best
  }, null)

  const sessionMeta = {
    sessionTag: `${faker.helpers.arrayElement(SESSION_PREFIXES)}-${faker.helpers.arrayElement(SESSION_TONES)}-${faker.number.int({ min: 11, max: 96 })}`,
    laneLabel: faker.helpers.arrayElement(['Priority Reply', 'Follow Up', 'Quiet List', 'Group Coordination']),
    localModeMessage: 'Conversations and contacts are ready. You can start handling messages directly.',
    deskNote: busiest
      ? `Handle ${busiest.contact.name}'s conversation first. Their last message and current unread status have synced to the list and details.`
      : 'Conversation network is ready. You can start chatting, pinning, or organizing conversations.',
  }

  return {
    contacts,
    conversations,
    moments,
    officialAccounts,
    miniPrograms,
    sessionMeta,
  }
}
