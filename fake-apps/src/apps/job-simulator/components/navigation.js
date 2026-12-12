export const JOB_STAGE_ORDER = [
  {
    id: 'discover',
    label: 'Job Discovery',
    path: '/apps/job-simulator',
    hint: 'First set your target position',
  },
  {
    id: 'resume',
    label: 'Resume Optimization',
    path: '/apps/job-simulator/resume',
    hint: 'Prepare your resume for submission',
  },
  {
    id: 'delivery',
    label: 'Application Progress',
    path: '/apps/job-simulator/delivery',
    hint: 'Track every application',
  },
  {
    id: 'interview',
    label: 'Interview Preparation',
    path: '/apps/job-simulator/interview',
    hint: 'Schedule and polish your answers',
  },
  {
    id: 'messages',
    label: 'Messages',
    path: '/apps/job-simulator/messages',
    hint: 'Respond to recruiters promptly',
  },
  {
    id: 'offer',
    label: 'Offer Decision',
    path: '/apps/job-simulator/offer',
    hint: 'Make trade-offs based on preferences',
  },
  {
    id: 'history',
    label: 'Progress Records',
    path: '/apps/job-simulator/history',
    hint: 'Review key milestones',
  },
  {
    id: 'referral',
    label: 'Referral Board',
    path: '/apps/job-simulator/referral',
    hint: 'Get referral opportunities',
  },
  {
    id: 'network',
    label: 'Professional Network',
    path: '/apps/job-simulator/network',
    hint: 'Expand professional relationships',
  },
  {
    id: 'dashboard',
    label: 'Career Dashboard',
    path: '/apps/job-simulator/dashboard',
    hint: 'Overall competitiveness analysis',
  },
  {
    id: 'skill-matching',
    label: 'Skill Matching',
    path: '/apps/job-simulator/skill-matching',
    hint: 'Assess skill match level',
  },
]

export const JOB_STAGE_PATH_MAP = JOB_STAGE_ORDER.reduce((acc, stage) => {
  acc[stage.id] = stage.path
  return acc
}, {})

export const BOTTOM_NAV_ITEMS = [
  {
    key: 'discover',
    label: 'Discover',
    icon: 'mdi-magnify',
    route: '/apps/job-simulator',
  },
  {
    key: 'delivery',
    label: 'Progress',
    icon: 'mdi-clipboard-list',
    route: '/apps/job-simulator/delivery',
  },
  {
    key: 'resume',
    label: 'Resume',
    icon: 'mdi-file-document-outline',
    route: '/apps/job-simulator/resume',
  },
  {
    key: 'interview',
    label: 'Interview',
    icon: 'mdi-microphone',
    route: '/apps/job-simulator/interview',
  },
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: 'mdi-chart-box',
    route: '/apps/job-simulator/dashboard',
  },
]

export const DRAWER_GROUPS = [
  {
    title: 'Decisions & Community',
    items: [
      {
        key: 'offer',
        label: 'Offer Comparison',
        icon: 'mdi-currency-usd',
        route: '/apps/job-simulator/offer',
      },
      {
        key: 'referral',
        label: 'Referral Board',
        icon: 'mdi-handshake',
        route: '/apps/job-simulator/referral',
      },
      {
        key: 'network',
        label: 'Professional Network',
        icon: 'mdi-account-group',
        route: '/apps/job-simulator/network',
      },
    ],
  },
  {
    title: 'Records & Tools',
    items: [
      {
        key: 'history',
        label: 'History',
        icon: 'mdi-history',
        route: '/apps/job-simulator/history',
      },
      {
        key: 'skill-matching',
        label: 'Skill Matching',
        icon: 'mdi-check-all',
        route: '/apps/job-simulator/skill-matching',
      },
    ],
  },
  {
    title: 'Other',
    items: [
      {
        key: 'help',
        label: 'Help & Feedback',
        icon: 'mdi-help-circle',
        route: '#',
      },
      {
        key: 'about',
        label: 'About',
        icon: 'mdi-information',
        route: '#',
      },
    ],
  },
]
