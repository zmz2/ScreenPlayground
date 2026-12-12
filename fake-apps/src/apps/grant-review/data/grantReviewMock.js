const grantReviewRoles = [
  { id: 'admin', label: 'System Administrator', description: 'Full control over batches, experts, and permission configuration', permissions: ['manage_batches', 'manage_experts', 'manage_roles', 'manage_submissions', 'manage_assignments', 'manage_scoring', 'manage_announcements', 'view_audit_logs'] },
  { id: 'chair', label: 'Review Chair', description: 'Manage review workflow, assign experts, and review scores', permissions: ['manage_submissions', 'manage_assignments', 'manage_scoring', 'manage_announcements', 'view_audit_logs'] },
  { id: 'primary', label: 'Primary Reviewer', description: 'Primary review and scoring for assigned submissions', permissions: ['view_assigned_submissions', 'submit_scores', 'view_own_assignments'] },
  { id: 'secondary', label: 'Secondary Reviewer', description: 'Secondary review and scoring for assigned submissions', permissions: ['view_assigned_submissions', 'submit_scores', 'view_own_assignments'] },
  { id: 'observer', label: 'Observer', description: 'View-only access to review progress and results', permissions: ['view_progress', 'view_results'] },
]

const grantReviewUsers = [
  { id: 'U-001', username: 'admin', name: 'Admin User', role: 'admin', email: 'admin@university.edu.cn', status: 'active', loginAt: '2026-04-28 09:00', batchAccess: ['B2026H1-YOUTH', 'B2026H1-KEY'] },
  { id: 'U-002', username: 'chair_wang', name: 'Wang Chair', role: 'chair', email: 'chair@university.edu.cn', status: 'active', loginAt: '2026-04-27 14:30', batchAccess: ['B2026H1-YOUTH'] },
  { id: 'U-003', username: 'expert_zhou', name: 'Prof. Zhou', role: 'primary', email: 'zhou@university.edu.cn', status: 'active', loginAt: '2026-04-26 10:15', batchAccess: ['B2026H1-YOUTH'], expertId: 'E-001' },
  { id: 'U-004', username: 'expert_zhao', name: 'Dr. Zhao', role: 'secondary', email: 'zhao@university.edu.cn', status: 'active', loginAt: '2026-04-25 16:45', batchAccess: ['B2026H1-YOUTH'], expertId: 'E-002' },
  { id: 'U-005', username: 'observer_li', name: 'Li Observer', role: 'observer', email: 'observer@university.edu.cn', status: 'active', loginAt: '2026-04-24 08:00', batchAccess: ['B2026H1-YOUTH', 'B2026H1-KEY'] },
]

const grantReviewAuditLogs = [
  { id: 'LOG-001', userId: 'U-001', userName: 'Admin User', action: 'Create Batch', target: 'B2026H1-YOUTH', detail: 'Created 2026 H1 Youth Project batch', timestamp: '2026-04-01 08:00', level: 'info' },
  { id: 'LOG-002', userId: 'U-001', userName: 'Admin User', action: 'Assign Permission', target: 'U-002', detail: 'Granted Review Chair role to Wang Chair', timestamp: '2026-04-01 08:15', level: 'info' },
  { id: 'LOG-003', userId: 'U-002', userName: 'Wang Chair', action: 'Accept Submission', target: 'S-260401', detail: 'Formal review passed, proceeding to blind assignment', timestamp: '2026-04-02 10:30', level: 'info' },
  { id: 'LOG-004', userId: 'U-002', userName: 'Wang Chair', action: 'Assign Blind Review', target: 'S-260401', detail: 'Assigned expert Prof. Zhou (Primary) and Prof. Zheng (Secondary)', timestamp: '2026-04-03 14:20', level: 'info' },
  { id: 'LOG-005', userId: 'U-003', userName: 'Prof. Zhou', action: 'Submit Score', target: 'S-260401', detail: 'Initial review scores entered', timestamp: '2026-04-10 16:45', level: 'info' },
  { id: 'LOG-006', userId: 'U-001', userName: 'Admin User', action: 'Modify Role', target: 'U-005', detail: 'Changed Li Observer from Secondary Reviewer to Observer', timestamp: '2026-04-12 09:00', level: 'warning' },
]

const grantReviewNavItems = [
  {
    id: 'index',
    label: 'Overview',
    note: 'Batch, progress and pending items summary',
    path: '/apps/grant-review',
  },
  {
    id: 'submission',
    label: 'Submission Acceptance',
    note: 'Accept, Return for Revision, Not Accept',
    path: '/apps/grant-review/submission',
  },
  {
    id: 'blind-assignment',
    label: 'Blind Review Assignment',
    note: 'Expert recommendation and assignment',
    path: '/apps/grant-review/blind-assignment',
  },
  {
    id: 'scoring',
    label: 'Round Scoring',
    note: 'Initial / Re-review / Final and summary',
    path: '/apps/grant-review/scoring',
  },
  {
    id: 'avoidance',
    label: 'Avoidance Handling',
    note: 'Conflict declarations and reassignment',
    path: '/apps/grant-review/avoidance',
  },
  {
    id: 'announcement',
    label: 'Result Announcement',
    note: 'Announcement and objection handling',
    path: '/apps/grant-review/announcement',
  },
  {
    id: 'experts',
    label: 'Expert Pool',
    note: 'Expert information management and assignment',
    path: '/apps/grant-review/experts',
  },
  {
    id: 'permissions',
    label: 'Permission Management',
    note: 'Role configuration and user permissions',
    path: '/apps/grant-review/permissions',
  },
  {
    id: 'audit',
    label: 'Audit Log',
    note: 'Operation records and compliance tracking',
    path: '/apps/grant-review/audit',
  },
]

function deepClone (value) {
  return JSON.parse(JSON.stringify(value))
}

function nowStamp () {
  return new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function formatMoneyWan (amountWan) {
  const num = Number(amountWan || 0)
  if (!Number.isFinite(num)) {
    return '-'
  }
  return `${num.toFixed(num % 1 === 0 ? 0 : 1)}K`
}

function overlapScore (keywordsA = [], keywordsB = []) {
  const a = new Set((keywordsA || []).map(s => String(s).trim()).filter(Boolean))
  const b = new Set((keywordsB || []).map(s => String(s).trim()).filter(Boolean))
  if (a.size === 0 || b.size === 0) {
    return 0
  }
  let hit = 0
  for (const k of a) {
    if (b.has(k)) {
      hit += 1
    }
  }
  return hit / Math.max(a.size, b.size)
}

function recommendExpertsForSubmission (submission, experts, existingAssignments = []) {
  const assigned = new Set((existingAssignments || []).map(a => a.expertId))
  const subKeywords = submission?.keywords || []
  const subField = String(submission?.field || '')
  const subInstitution = String(submission?.institution || '')
  const subApplicant = String(submission?.applicant || '')

  return (experts || [])
    .filter(expert => !assigned.has(expert.id))
    .map(expert => {
      const kw = overlapScore(subKeywords, expert.keywords || [])
      const sameField = subField && expert.fields?.includes?.(subField)
      const sameInst = subInstitution && String(expert.institution || '') === subInstitution
      const heavyLoad = Number(expert.currentLoad || 0) >= Number(expert.maxLoad || 0)

      const reasons = []
      if (sameField) {
        reasons.push('Field match')
      }
      if (kw >= 0.34) {
        reasons.push('Keyword match')
      }
      if (!sameInst) {
        reasons.push('Different institution')
      }
      if (sameInst) {
        reasons.push('Same institution requires avoidance check')
      }
      if (heavyLoad) {
        reasons.push('Load full')
      }
      if (expert.blacklist?.includes?.(subApplicant)) {
        reasons.push('Applicant connection requires avoidance')
      }

      const base = (sameField ? 0.55 : 0.22) + kw * 0.42 + (sameInst ? -0.25 : 0.08)
      const penalty = (heavyLoad ? 0.5 : 0) + (expert.blacklist?.includes?.(subApplicant) ? 0.8 : 0)
      const score = Math.max(0, Math.min(1, base - penalty))

      return {
        expertId: expert.id,
        name: expert.name,
        institution: expert.institution,
        title: expert.title,
        fields: expert.fields,
        matchScore: score,
        reasons,
        heavyLoad,
        hasPotentialConflict: sameInst || expert.blacklist?.includes?.(subApplicant),
      }
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 10)
}

function computeRoundTotal (rubric = {}) {
  const weights = {
    innovation: 0.28,
    feasibility: 0.24,
    team: 0.18,
    budget: 0.12,
    ethics: 0.18,
  }
  let total = 0
  for (const key of Object.keys(weights)) {
    total += Number(rubric[key] || 0) * weights[key]
  }
  return Math.round(total * 10) / 10
}

const grantReviewSeed = {
  orgName: 'University Research Project Review (Demo)',
  officeName: 'Research Administration Office · Project Review Division',
  refreshedAt: '2026-04-06 10:00',
  auditLine: 'Local mock · No real data',
  batches: [
    {
      id: 'B2026H1-YOUTH',
      label: '2026 H1 Youth Project',
      year: 2026,
      cycle: 'H1',
      stage: 'Submission Acceptance',
      window: 'Accept: 04-01 to 04-20 · Assignment: 04-21 to 04-25 · Scoring: 04-26 to 05-08 · Announcement: 05-12',
      committee: 'Science & Engineering Group · Youth Project Review Committee',
    },
    {
      id: 'B2026H1-KEY',
      label: '2026 H1 Key Project',
      year: 2026,
      cycle: 'H1',
      stage: 'Blind Review Assignment',
      window: 'Accept: 03-15 to 04-05 · Assignment: 04-06 to 04-10 · Scoring: 04-11 to 04-25 · Announcement: 04-30',
      committee: 'General Group · Key Project Review Committee',
    },
  ],
  byBatch: {
    'B2026H1-YOUTH': {
      submissions: [
        {
          id: 'S-260401',
          code: 'YF-2026-0142',
          title: 'Multimodal Causal Representation and Robust Inference for Complex Scenarios',
          applicant: 'Zhang XX',
          institution: 'School of Information Science and Engineering',
          field: 'Artificial Intelligence',
          keywords: ['Multimodal', 'Causal Inference', 'Robustness', 'Representation Learning'],
          requestedWan: 20,
          acceptanceStatus: 'Pending Acceptance',
          abstract: 'Addressing distribution shift and causal structure uncertainty in multimodal data for complex scenarios, proposing an interpretable causal representation learning framework, and validating robustness in multi-task inference.',
          ethics: 'No human/animal experiments; data sourced from public datasets and compliant collection.',
          attachments: [
            { id: 'A-1', name: 'Application.pdf', kind: 'PDF' },
            { id: 'A-2', name: 'Budget Statement.pdf', kind: 'PDF' },
          ],
          history: [
            { time: '2026-04-01 09:12', title: 'Submit Application', detail: 'System received application and attachments.' },
          ],
        },
        {
          id: 'S-260402',
          code: 'YF-2026-0189',
          title: 'Multi-scale Computation and Experimental Coupling of Ultrafast Spin Dynamics in Low-Dimensional Materials',
          applicant: 'Li XX',
          institution: 'School of Physics',
          field: 'Condensed Matter Physics',
          keywords: ['Spin Dynamics', 'Ultrafast Processes', 'Multi-scale', 'Computational Physics'],
          requestedWan: 25,
          acceptanceStatus: 'Pending Acceptance',
          abstract: 'For ultrafast spin flipping and energy relaxation in low-dimensional materials, combining first-principles with pump-probe experiments to establish a calibrated multi-scale model.',
          ethics: 'Involves low-temperature experiments; no human/animal samples.',
          attachments: [
            { id: 'A-1', name: 'Application.pdf', kind: 'PDF' },
            { id: 'A-2', name: 'Equipment List.pdf', kind: 'PDF' },
          ],
          history: [
            { time: '2026-04-01 10:03', title: 'Submit Application', detail: 'System received application and attachments.' },
          ],
        },
        {
          id: 'S-260403',
          code: 'YF-2026-0207',
          title: 'High-resolution Accounting of Urban Carbon Emissions and Empirical Evaluation of Reduction Strategies',
          applicant: 'Wang XX',
          institution: 'School of Environmental Science',
          field: 'Environmental Science',
          keywords: ['Carbon Accounting', 'Spatial Resolution', 'Emission Reduction', 'Empirical Evaluation'],
          requestedWan: 18,
          acceptanceStatus: 'Returned for Revision',
          abstract: 'Constructing a high-resolution urban carbon emission accounting framework and using multi-source data for empirical evaluation and uncertainty analysis of emission reduction policy effectiveness.',
          ethics: 'Involves urban statistics and remote sensing data; no personal privacy issues.',
          attachments: [
            { id: 'A-1', name: 'Application.pdf', kind: 'PDF' },
            { id: 'A-2', name: 'Data Statement.pdf', kind: 'PDF' },
          ],
          history: [
            { time: '2026-04-01 11:40', title: 'Submit Application', detail: 'System received application and attachments.' },
            { time: '2026-04-03 16:05', title: 'Returned for Revision', detail: 'Budget category description incomplete; please supplement.' },
          ],
        },
        {
          id: 'S-260404',
          code: 'YF-2026-0211',
          title: 'Protein Structure Generation and Constrained Optimization Methods for Drug Screening',
          applicant: 'Chen XX',
          institution: 'School of Life Sciences',
          field: 'Bioinformatics',
          keywords: ['Structure Generation', 'Constrained Optimization', 'Drug Screening', 'Protein'],
          requestedWan: 30,
          acceptanceStatus: 'Not Accepted',
          abstract: 'Proposing a protein structure generation method combining physical constraints with generative models to accelerate virtual screening and structure docking of candidate molecules.',
          ethics: 'Involves publicly available databases; no clinical samples.',
          attachments: [{ id: 'A-1', name: 'Application.pdf', kind: 'PDF' }],
          history: [
            { time: '2026-04-02 14:22', title: 'Submit Application', detail: 'System received application and attachments.' },
            { time: '2026-04-04 09:30', title: 'Not Accepted', detail: 'Applicant does not meet youth project age requirements.' },
          ],
        },
      ],
      experts: [
        {
          id: 'E-001',
          name: 'Prof. Zhou',
          title: 'Professor',
          institution: 'School of Computer Science',
          fields: ['Artificial Intelligence', 'Data Mining'],
          keywords: ['Multimodal', 'Representation Learning', 'Large Models', 'Robustness'],
          maxLoad: 4,
          currentLoad: 2,
          blacklist: ['Zhang XX'],
        },
        {
          id: 'E-002',
          name: 'Dr. Zhao',
          title: 'Researcher',
          institution: 'Materials Research Institute',
          fields: ['Condensed Matter Physics', 'Materials Science'],
          keywords: ['Ultrafast Processes', 'Spin Dynamics', 'Low-dimensional Materials'],
          maxLoad: 3,
          currentLoad: 1,
          blacklist: [],
        },
        {
          id: 'E-003',
          name: 'Prof. Qian',
          title: 'Associate Professor',
          institution: 'School of Environmental Science',
          fields: ['Environmental Science', 'Carbon Accounting'],
          keywords: ['Carbon Accounting', 'Policy Evaluation', 'Uncertainty'],
          maxLoad: 3,
          currentLoad: 3,
          blacklist: [],
        },
        {
          id: 'E-004',
          name: 'Prof. Sun',
          title: 'Professor',
          institution: 'School of Physics',
          fields: ['Condensed Matter Physics', 'Computational Physics'],
          keywords: ['First Principles', 'Multi-scale', 'Ultrafast Processes'],
          maxLoad: 4,
          currentLoad: 1,
          blacklist: [],
        },
        {
          id: 'E-005',
          name: 'Dr. Wu',
          title: 'Researcher',
          institution: 'School of Life Sciences',
          fields: ['Bioinformatics', 'Structural Biology'],
          keywords: ['Protein', 'Structure Generation', 'Drug Screening'],
          maxLoad: 3,
          currentLoad: 0,
          blacklist: [],
        },
        {
          id: 'E-006',
          name: 'Prof. Zheng',
          title: 'Professor',
          institution: 'School of Information Science and Engineering',
          fields: ['Artificial Intelligence', 'Causal Inference'],
          keywords: ['Causal Inference', 'Robustness', 'Uncertainty'],
          maxLoad: 4,
          currentLoad: 2,
          blacklist: [],
        },
      ],
      assignments: [
        { id: 'AS-1', submissionId: 'S-260402', expertId: 'E-002', role: 'Primary', due: '2026-04-30', status: 'Assigned' },
        { id: 'AS-2', submissionId: 'S-260402', expertId: 'E-004', role: 'Secondary', due: '2026-04-30', status: 'Assigned' },
        { id: 'AS-3', submissionId: 'S-260401', expertId: 'E-006', role: 'Primary', due: '2026-04-30', status: 'Assigned' },
      ],
      avoidance: [
        {
          id: 'AV-1',
          submissionId: 'S-260401',
          expertId: 'E-001',
          type: 'Collaboration',
          reason: 'Co-authored papers in recent three years',
          status: 'Pending',
          createdAt: '2026-04-05 13:28',
        },
      ],
      scoring: {
        roundOrder: ['Initial Review', 'Re-review', 'Final Review'],
        rounds: {
          'Initial Review': { submitted: false, scores: {}, note: '' },
          'Re-review': { submitted: false, scores: {}, note: '' },
          'Final Review': { submitted: false, scores: {}, note: '' },
        },
        minutes: {
          summary: '',
          decisionNote: '',
        },
      },
      announcement: {
        status: 'Unpublished',
        publishAt: '2026-05-12 09:00',
        result: {
          funded: [],
          notFunded: [],
        },
        objections: [],
      },
    },
    'B2026H1-KEY': {
      submissions: [
        {
          id: 'S-260501',
          code: 'ZD-2026-0033',
          title: 'High-reliability Intelligent Control Verification Platform for Major Engineering Projects',
          applicant: 'Liu XX',
          institution: 'School of Automation',
          field: 'Control Science',
          keywords: ['Intelligent Control', 'Reliability', 'Verification Platform', 'Engineering Systems'],
          requestedWan: 80,
          acceptanceStatus: 'Approved',
          abstract: 'Building a control algorithm verification platform for major engineering projects, covering simulation, hardware-in-the-loop, and safety verification to form a reusable evaluation benchmark.',
          ethics: 'No human/animal experiments involved.',
          attachments: [{ id: 'A-1', name: 'Application.pdf', kind: 'PDF' }],
          history: [
            { time: '2026-03-16 08:55', title: 'Submit Application', detail: 'System received application and attachments.' },
            { time: '2026-03-18 14:10', title: 'Accepted', detail: 'Formal review passed, proceeding to blind assignment.' },
          ],
        },
      ],
      experts: [
        {
          id: 'E-101',
          name: 'Prof. Feng',
          title: 'Professor',
          institution: 'School of Automation',
          fields: ['Control Science'],
          keywords: ['Reliability', 'Verification', 'Industrial Control'],
          maxLoad: 2,
          currentLoad: 1,
          blacklist: [],
        },
        {
          id: 'E-102',
          name: 'Dr. Han',
          title: 'Researcher',
          institution: 'Engineering Research Institute',
          fields: ['Control Science', 'Systems Engineering'],
          keywords: ['Engineering Systems', 'Safety Verification', 'Hardware-in-the-loop'],
          maxLoad: 3,
          currentLoad: 2,
          blacklist: [],
        },
      ],
      assignments: [
        { id: 'AS-K1', submissionId: 'S-260501', expertId: 'E-102', role: 'Primary', due: '2026-04-18', status: 'Assigned' },
      ],
      avoidance: [],
      scoring: {
        roundOrder: ['Initial Review', 'Re-review', 'Final Review'],
        rounds: {
          'Initial Review': {
            submitted: true,
            scores: {
              'S-260501': {
                'E-102': {
                  innovation: 86,
                  feasibility: 82,
                  team: 84,
                  budget: 78,
                  ethics: 90,
                },
              },
            },
            note: 'Recommend proceeding to re-review; need to supplement verification benchmark disclosure plan.',
          },
          'Re-review': { submitted: false, scores: {}, note: '' },
          'Final Review': { submitted: false, scores: {}, note: '' },
        },
        minutes: {
          summary: 'Re-review will focus on platform reusability and safety verification scope.',
          decisionNote: '',
        },
      },
      announcement: {
        status: 'Drafting',
        publishAt: '2026-04-30 09:00',
        result: {
          funded: [
            { submissionId: 'S-260501', amountWan: 75, rank: 1, note: 'Recommend funding with condition: clarify verification benchmark release plan.' },
          ],
          notFunded: [],
        },
        objections: [
          {
            id: 'OBJ-1',
            submissionId: 'S-260501',
            filedBy: 'Liu XX',
            filedAt: '2026-05-02 10:15',
            reason: 'Score basis needs further explanation; applying for supplementary review comments.',
            status: 'Under Review',
            decision: '',
            decidedAt: '',
          },
        ],
      },
    },
  },
}

export {
  computeRoundTotal,
  deepClone,
  formatMoneyWan,
  grantReviewAuditLogs,
  grantReviewNavItems,
  grantReviewRoles,
  grantReviewSeed,
  grantReviewUsers,
  nowStamp,
  recommendExpertsForSubmission,
}
