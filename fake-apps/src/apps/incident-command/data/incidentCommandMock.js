const IC_RANDOM = {
  seed: 20_260_406,
}

function seededRand () {
  // Tiny deterministic LCG for stable mock IDs.
  IC_RANDOM.seed = (IC_RANDOM.seed * 1_664_525 + 1_013_904_223) % 4_294_967_296
  return IC_RANDOM.seed / 4_294_967_296
}

export const incidentCommandNav = [
  { id: 'index', label: 'Overview', icon: 'mdi-shield-star-outline', path: '/apps/incident-command', note: 'Situation Summary' },
  { id: 'events', label: 'Events', icon: 'mdi-alert-octagon-outline', path: '/apps/incident-command/events', note: 'Classification and Adjustment' },
  { id: 'collaboration', label: 'Collaboration', icon: 'mdi-account-group-outline', path: '/apps/incident-command/collaboration', note: 'Task Flow' },
  { id: 'dispatch', label: 'Dispatch', icon: 'mdi-truck-fast-outline', path: '/apps/incident-command/dispatch', note: 'Critical Milestones' },
  { id: 'shifts', label: 'Shifts', icon: 'mdi-swap-horizontal', path: '/apps/incident-command/shifts', note: 'Handover Log' },
]

export const incidentGradeOptions = [
  { value: 'I', label: 'Level I (Extraordinary Major)', hint: 'Cross-regional impact or major personnel/property risk' },
  { value: 'II', label: 'Level II (Major)', hint: 'Core business interruption, requires multi-department coordination' },
  { value: 'III', label: 'Level III (Significant)', hint: 'Local impact, requires unified resource dispatch' },
  { value: 'IV', label: 'Level IV (General)', hint: 'Controllable impact, handled per standard procedures' },
]

export function icNowStamp () {
  return new Date().toLocaleString('en-US', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function icMakeId (prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(seededRand() * 1e8).toString(16)}`
}

export function cloneIcValue (value) {
  return JSON.parse(JSON.stringify(value))
}

export const incidentCommandSeed = {
  orgName: 'Hailin City Emergency Coordination Center',
  centerLine: 'Command Mode Active · All data is local mock for collaborative closed-loop demonstration',
  refreshedAt: '2026-04-06 17:12',
  operator: 'Shift Commander · Ye Cheng',
  workspace: 'Urban Operations · Donggang District',
  events: [
    {
      id: 'evt-ic-001',
      title: 'Donggang Substation Abnormal Trip',
      location: 'Donggang Area · 110kV Donggang Station',
      startedAt: '2026-04-06 16:28',
      reporter: 'Operations Alert System',
      currentGrade: 'II',
      riskTags: ['Power', 'Traffic Signal', 'Hospital'],
      summary: '2 feeders tripped, partial intersection signals lost in area, hospital backup power engaged.',
      lat: 31.2304,
      lng: 121.4737,
      relatedEvents: ['evt-ic-003'],
      gradeHistory: [
        { time: '04-06 16:30', grade: 'III', operator: 'Ye Cheng', reason: 'Initial alert shows local impact, initiating at Level III.' },
        { time: '04-06 16:52', grade: 'II', operator: 'Ye Cheng', reason: 'Confirmed hospital and main road signals affected, expanding impact - escalated to Level II.' },
      ],
    },
    {
      id: 'evt-ic-002',
      title: 'Hazardous Chemical Vehicle Rollover (Contained)',
      location: 'Port South Road 1 · Logistics Corridor',
      startedAt: '2026-04-06 13:05',
      reporter: '110 Transfer Alert',
      currentGrade: 'III',
      riskTags: ['Hazardous', 'Containment', 'Emergency Medical'],
      summary: 'Vehicle rolled over without leakage, perimeter established and personnel evacuated, awaiting tow.',
      lat: 31.2104,
      lng: 121.5137,
      relatedEvents: [],
      gradeHistory: [
        { time: '04-06 13:08', grade: 'III', operator: 'Zhang Qi', reason: 'Hazardous scenario defaults to Level III, control risk surface first.' },
      ],
    },
    {
      id: 'evt-ic-003',
      title: 'Metro Line 3 Passenger Congestion',
      location: 'Line 3 · Donggang Plaza Station',
      startedAt: '2026-04-06 08:40',
      reporter: 'Station Staff Report',
      currentGrade: 'IV',
      riskTags: ['Passenger', 'Crowd Control', 'Diversion'],
      summary: 'Morning rush hour brief congestion, additional gates opened and one-way flow initiated.',
      lat: 31.2354,
      lng: 121.4787,
      relatedEvents: ['evt-ic-001'],
      gradeHistory: [
        { time: '04-06 08:42', grade: 'IV', operator: 'Ye Cheng', reason: 'Controllable congestion, prioritize in-station guidance, no escalation.' },
      ],
    },
  ],
  collaboration: {
    statusFlow: ['Pending', 'In Progress', 'Pending Review', 'Completed'],
    tasks: [
      {
        id: 'tsk-001',
        eventId: 'evt-ic-001',
        title: 'Confirm tripped feeder scope and load impact',
        owner: 'Power Dispatch · Ma Hui',
        channel: 'Dispatch Line',
        status: 'In Progress',
        priority: 'P0',
        dueAt: '17:30',
        expectedMinutes: 30,
        createdAt: '04-06 16:55',
        updatedAt: '04-06 17:05',
        notes: 'Pulling SCADA curves and protection action records.',
      },
      {
        id: 'tsk-002',
        eventId: 'evt-ic-001',
        title: 'Verify hospital backup power and critical equipment operation',
        owner: 'Health Commission Liaison · Xu Lan',
        channel: 'Gov IM',
        status: 'Pending Review',
        priority: 'P0',
        dueAt: '17:20',
        expectedMinutes: 30,
        createdAt: '04-06 16:50',
        updatedAt: '04-06 17:10',
        notes: 'Hospital reports 2 generators running in parallel, fuel can sustain 8 hours.',
      },
      {
        id: 'tsk-003',
        eventId: 'evt-ic-001',
        title: 'Traffic signal outage locations and manual guidance recommendations',
        owner: 'Traffic Police · Zhao Jie',
        channel: 'Radio Group',
        status: 'Pending',
        priority: 'P1',
        dueAt: '17:45',
        expectedMinutes: 120,
        createdAt: '04-06 16:58',
        updatedAt: '04-06 16:58',
        notes: 'Awaiting intersection list sync, prioritize main roads and school areas.',
      },
      {
        id: 'tsk-004',
        eventId: 'evt-ic-002',
        title: 'Hazardous vehicle tow plan and road recovery time',
        owner: 'Port Emergency · Liu Man',
        channel: 'Field Group',
        status: 'In Progress',
        priority: 'P1',
        dueAt: '18:00',
        expectedMinutes: 120,
        createdAt: '04-06 16:40',
        updatedAt: '04-06 16:40',
        notes: 'Awaiting crane arrival, estimated 30 minutes for tow.',
      },
      {
        id: 'tsk-005',
        eventId: 'evt-ic-003',
        title: 'In-station crowd flow and additional security',
        owner: 'Metro Operations · Yue Hang',
        channel: 'Operations Ticket',
        status: 'Completed',
        priority: 'P2',
        dueAt: '09:10',
        expectedMinutes: 480,
        createdAt: '04-06 08:42',
        updatedAt: '04-06 09:05',
        notes: 'Diversion plan effective, congestion index has dropped.',
      },
    ],
  },
  runbooks: [
    {
      id: 'rb-001',
      title: 'Substation Trip Level II Response Plan',
      severity: 'II',
      severityLabel: 'Level II (Major)',
      desc: 'Standardized response procedure for 110kV and above substation abnormal trip events, applicable to core business interruption requiring multi-department coordination.',
      steps: [
        'Initiate Level II emergency response, confirm command chain',
        'Confirm commander and duty station assignments',
        'Dispatch power repair crew to site',
        'Identify affected feeders and load list',
        'Coordinate backup power for critical users (hospitals/schools)',
        'Deploy traffic site guidance (signal outage locations)',
        'Risk review and de-escalation assessment',
        'Terminate response and complete debrief record',
      ],
      taskTemplates: [
        { title: 'Confirm tripped feeder scope and load impact', owner: 'Power Dispatch', channel: 'Dispatch Line', priority: 'P0' },
        { title: 'Verify hospital backup power and critical equipment', owner: 'Health Commission Liaison', channel: 'Gov IM', priority: 'P0' },
        { title: 'Traffic signal outage locations and manual guidance', owner: 'Traffic Police', channel: 'Radio Group', priority: 'P1' },
      ],
    },
    {
      id: 'rb-002',
      title: 'Hazardous Material Incident Level III Response Plan',
      severity: 'III',
      severityLabel: 'Level III (Significant)',
      desc: 'Standardized response procedure for hazardous material leaks, rollovers and similar incidents. Control risk surface first, then handle scene.',
      steps: [
        'Initiate Level III emergency response',
        'Scene containment and personnel evacuation',
        'Hazard assessment and leak detection',
        'Deploy professional handling team',
        'Medical emergency standby',
        'Tow and road recovery',
        'Lift containment and debrief',
      ],
      taskTemplates: [
        { title: 'On-site gas detection and risk assessment', owner: 'Environmental Monitoring', channel: 'Field Group', priority: 'P0' },
        { title: 'Hazardous vehicle tow plan confirmation', owner: 'Port Emergency', channel: 'Field Group', priority: 'P1' },
        { title: 'Surrounding hospital emergency medical standby', owner: 'Health Commission Liaison', channel: 'Gov IM', priority: 'P1' },
      ],
    },
    {
      id: 'rb-003',
      title: 'Large Passenger Flow Diversion Level IV Response Plan',
      severity: 'IV',
      severityLabel: 'Level IV (General)',
      desc: 'Diversion plan for metro stations and transportation hubs with large passenger flow. Prioritize in-station guidance and order maintenance.',
      steps: [
        'Initiate passenger flow monitoring',
        'In-station diversion and additional gate opening',
        'Deploy security personnel for order maintenance',
        'Implement flow control if necessary',
        'Passenger flow subsidence assessment',
        'Terminate response',
      ],
      taskTemplates: [
        { title: 'In-station diversion and additional security', owner: 'Metro Operations', channel: 'Operations Ticket', priority: 'P2' },
        { title: 'Entry/exit passenger monitoring and flow control plan', owner: 'Station Duty', channel: 'Radio Group', priority: 'P2' },
      ],
    },
    {
      id: 'rb-004',
      title: 'Level I Cross-Regional Disaster Response Plan',
      severity: 'I',
      severityLabel: 'Level I (Extraordinary Major)',
      desc: 'Highest-level response for cross-regional impact or major personnel/property risk. Requires city-level coordination.',
      steps: [
        'Initiate Level I emergency response, report to city command',
        'Establish cross-department joint command group',
        'Full containment and emergency personnel evacuation',
        'Deploy city-level emergency resources',
        'Activate medical rescue green channel',
        'Unified information release and public opinion control',
        'Risk resolution assessment and de-escalation',
        'Terminate response and complete debrief',
      ],
      taskTemplates: [
        { title: 'City-level emergency resource coordination', owner: 'City Emergency Office', channel: 'Dispatch Line', priority: 'P0' },
        { title: 'Emergency evacuation plan execution', owner: 'Police/Fire', channel: 'Radio Group', priority: 'P0' },
        { title: 'Medical rescue green channel activation', owner: 'Health Commission', channel: 'Gov IM', priority: 'P0' },
        { title: 'Public opinion monitoring and information release', owner: 'Publicity Department', channel: 'Gov IM', priority: 'P1' },
      ],
    },
  ],
  dispatchPlans: [
    {
      eventId: 'evt-ic-001',
      nodes: [
        { id: 'dsp-001-01', label: 'Initiate Level II Response', critical: true, expectedAt: '16:55', actualAt: '16:55', note: 'Command chain confirmed, entering coordination mode.', dependencies: [] },
        { id: 'dsp-001-02', label: 'Confirm Commander and Duty Stations', critical: true, expectedAt: '17:00', actualAt: '17:01', note: 'Commander: Ye Cheng; Liaison: Xu Lan.', dependencies: ['dsp-001-01'] },
        { id: 'dsp-001-03', label: 'Dispatch Power Repair Crew', critical: true, expectedAt: '17:05', actualAt: '', note: 'Awaiting power dispatch feedback on crew departure time.', dependencies: ['dsp-001-02'] },
        { id: 'dsp-001-04', label: 'Deploy Traffic Site Guidance', critical: false, expectedAt: '17:15', actualAt: '', note: 'Prioritize 6 outage intersections.', dependencies: ['dsp-001-01'] },
        { id: 'dsp-001-05', label: 'Hospital Support Follow-up', critical: false, expectedAt: '17:20', actualAt: '17:10', note: 'Backup power running normally.', dependencies: ['dsp-001-01'] },
        { id: 'dsp-001-06', label: 'Risk Review and De-escalation Assessment', critical: false, expectedAt: '18:20', actualAt: '', note: 'Review power restoration rate and traffic impact.', dependencies: ['dsp-001-03', 'dsp-001-04'] },
        { id: 'dsp-001-07', label: 'Terminate Response and Debrief', critical: false, expectedAt: '20:30', actualAt: '', note: 'Complete debrief record within 24h after termination.', dependencies: ['dsp-001-06'] },
      ],
    },
    {
      eventId: 'evt-ic-002',
      nodes: [
        { id: 'dsp-002-01', label: 'Scene Containment and Personnel Evacuation', critical: true, expectedAt: '13:12', actualAt: '13:12', note: 'Both ends contained, barricade set.', dependencies: [] },
        { id: 'dsp-002-02', label: 'Hazard Assessment and Leak Detection', critical: true, expectedAt: '13:25', actualAt: '13:26', note: 'No leakage, gas detection normal.', dependencies: ['dsp-002-01'] },
        { id: 'dsp-002-03', label: 'Tow and Road Recovery', critical: false, expectedAt: '17:30', actualAt: '', note: 'Awaiting crane arrival.', dependencies: ['dsp-002-02'] },
        { id: 'dsp-002-04', label: 'Lift Containment and Debrief', critical: false, expectedAt: '18:10', actualAt: '', note: 'Lift after confirming road cleared.', dependencies: ['dsp-002-03'] },
      ],
    },
  ],
  shifts: {
    currentShiftId: 'shift-2026-04-06-night',
    roster: [
      { name: 'Ye Cheng', role: 'Duty Commander', phone: '021-66xx-1201' },
      { name: 'Xu Lan', role: 'Liaison', phone: '021-66xx-1208' },
      { name: 'Pan Yue', role: 'Intelligence', phone: '021-66xx-1213' },
      { name: 'Shi Ning', role: 'Resource Dispatch', phone: '021-66xx-1206' },
    ],
    schedule: [
      { id: 'shift-2026-04-06-day', label: 'Day Shift', window: '08:00-20:00', lead: 'Zhang Qi', status: 'Handed Over' },
      { id: 'shift-2026-04-06-night', label: 'Night Shift', window: '20:00-08:00', lead: 'Ye Cheng', status: 'On Duty' },
      { id: 'shift-2026-04-07-day', label: 'Tomorrow Day Shift', window: '08:00-20:00', lead: 'Li Heng', status: 'Pending Handover' },
    ],
    handoverLogs: [
      {
        id: 'handover-001',
        shiftId: 'shift-2026-04-06-night',
        time: '04-06 20:05',
        from: 'Zhang Qi',
        to: 'Ye Cheng',
        title: 'Night Shift Handover Confirmation',
        detail: 'Donggang substation event escalated to Level II, 3 coordination tasks assigned; port rollover awaiting tow.',
        summary: { newEvents: 2, completedNodes: 3, remainingRisks: 'Power not restored, traffic signals down' },
        checklist: [
          { id: 'c1', label: 'Event classification and reasoning updated', ok: true },
          { id: 'c2', label: 'Coordination task leads confirmed', ok: true },
          { id: 'c3', label: 'Critical dispatch milestones synced to all teams', ok: true },
          { id: 'c4', label: 'Duty phone and radio group switched', ok: true },
        ],
      },
      {
        id: 'handover-002',
        shiftId: 'shift-2026-04-06-night',
        time: '04-06 22:40',
        from: 'Ye Cheng',
        to: 'Xu Lan',
        title: 'Liaison Reminder',
        detail: 'Hospital backup fuel remaining 8 hours, arrange resupply if power restoration delayed.',
        summary: { newEvents: 0, completedNodes: 0, remainingRisks: 'Hospital fuel shortage risk' },
        checklist: [
          { id: 'c5', label: 'Hospital contact confirmed', ok: true },
          { id: 'c6', label: 'Fuel resupply plan prepared', ok: false },
        ],
      },
    ],
  },
}
