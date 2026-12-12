export const carbonOpsNavItems = [
  { id: 'baseline', label: 'Emission Baseline', path: '/apps/carbon-ops', icon: 'mdi-chart-bar' },
  { id: 'correction', label: 'Correction Workshop', path: '/apps/carbon-ops/correction', icon: 'mdi-tools' },
  { id: 'verification', label: 'Verification Track', path: '/apps/carbon-ops/verification', icon: 'mdi-ship-wheel' },
  { id: 'factor', label: 'Factor Lab', path: '/apps/carbon-ops/factor', icon: 'mdi-flask' },
  { id: 'collaboration', label: 'Collaboration Hub', path: '/apps/carbon-ops/collaboration', icon: 'mdi-account-group' },
]

const now = () => new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
function futureDays (n) {
  const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const carbonOpsSeed = {
  orgName: 'East China Smart Manufacturing Group',
  siteName: 'Lingang Production Base',
  periodLabel: '2026 Q1',
  refreshedAt: now(),
  currentUser: { name: 'Zhang San', role: 'Admin' },
  emissionTrend: [35.2, 38.1, 42.5, 44.8, 41.2, 142.1],
  complianceCalendar: [
    { id: 'cc-01', date: futureDays(3), type: 'internal', title: 'Internal Verification Deadline', description: 'Q1 internal verification must complete on-site inspection', related: 'ver-2026-q1' },
    { id: 'cc-02', date: futureDays(7), type: 'external', title: 'External Audit Appointment', description: 'Third-party audit institution entry', related: 'ver-2026-q1' },
    { id: 'cc-03', date: futureDays(14), type: 'report', title: 'Emission Report Submission', description: 'Submit Q1 emission report to Ecological Environment Bureau', related: null },
    { id: 'cc-04', date: futureDays(21), type: 'report', title: 'Annual Reduction Report Submission', description: 'Annual emission reduction target achievement report', related: null },
  ],
  thresholds: { verificationStuckDays: 7, correctionPendingArchiveDays: 3, ledgerCorrectionStuckDays: 3, annualEmissionLimit: 2500 },
  ledgerEntries: [
    { id: 'L-001', name: 'Boiler Natural Gas Combustion', sourceType: 'Stationary Combustion', scope: 'Scope 1', factorId: 'fv-2026-01', emissionTons: 28.4, status: 'Pending Verification', projectId: 'pj-01', createdAt: '2026-03-01 09:40', updatedAt: '2026-04-05 18:20', operator: 'Zhang Min', locked: false, auditLog: [{ ts: '2026-03-01 09:40', operator: 'System', action: 'Created', from: '-', to: 'Pending Verification' }] },
    { id: 'L-002', name: 'Diesel Forklift Consumption', sourceType: 'Mobile Combustion', scope: 'Scope 1', factorId: 'fv-2025-02', emissionTons: 10.2, status: 'Correcting', projectId: 'pj-02', createdAt: '2026-03-02 13:15', updatedAt: '2026-04-05 15:30', operator: 'Liu Hao', locked: false, auditLog: [{ ts: '2026-03-02 13:15', operator: 'System', action: 'Created', from: '-', to: 'Pending Verification' }, { ts: '2026-04-04 08:50', operator: 'System', action: 'Status Change', from: 'Pending Verification', to: 'Correcting' }] },
    { id: 'L-003', name: 'Office Building Purchased Electricity', sourceType: 'Purchased Electricity', scope: 'Scope 2', factorId: 'fv-2026-02', emissionTons: 44.8, status: 'Verified', projectId: 'pj-03', createdAt: '2026-03-01 10:00', updatedAt: '2026-04-04 17:05', operator: 'Chen Yao', locked: true, auditLog: [{ ts: '2026-03-01 10:00', operator: 'System', action: 'Created', from: '-', to: 'Pending Verification' }, { ts: '2026-04-04 17:05', operator: 'System', action: 'Status Change', from: 'Pending Verification', to: 'Verified' }] },
    { id: 'L-004', name: 'Cooling Station Purchased Electricity', sourceType: 'Purchased Electricity', scope: 'Scope 2', factorId: 'fv-2026-02', emissionTons: 28.1, status: 'Correcting', projectId: 'pj-01', createdAt: '2026-03-02 14:20', updatedAt: '2026-04-05 10:12', operator: 'Huang Lu', locked: false, auditLog: [{ ts: '2026-03-02 14:20', operator: 'System', action: 'Created', from: '-', to: 'Pending Verification' }, { ts: '2026-04-05 10:12', operator: 'Huang Lu', action: 'Status Change', from: 'Pending Verification', to: 'Correcting' }] },
    { id: 'L-005', name: 'Supply Chain Logistics Transport', sourceType: 'Logistics Transport', scope: 'Scope 3', factorId: 'fv-2025-02', emissionTons: 15.6, status: 'Pending Verification', projectId: 'pj-04', createdAt: '2026-03-03 23:40', updatedAt: '2026-04-03 19:20', operator: 'Song Ning', locked: false, auditLog: [{ ts: '2026-03-03 23:40', operator: 'System', action: 'Created', from: '-', to: 'Pending Verification' }] },
    { id: 'L-006', name: 'Outsourced Waste Disposal', sourceType: 'Waste', scope: 'Scope 3', factorId: 'fv-2026-01', emissionTons: 7.9, status: 'Verified', projectId: 'pj-03', createdAt: '2026-03-01 08:30', updatedAt: '2026-04-05 12:18', operator: 'Zhou Ying', locked: true, auditLog: [{ ts: '2026-03-01 08:30', operator: 'System', action: 'Created', from: '-', to: 'Pending Verification' }, { ts: '2026-04-05 12:18', operator: 'System', action: 'Status Change', from: 'Pending Verification', to: 'Verified' }] },
    { id: 'L-007', name: 'Employee Commute Emissions', sourceType: 'Business Travel', scope: 'Scope 3', factorId: 'fv-2025-02', emissionTons: 4.4, status: 'Archived', projectId: 'pj-02', createdAt: '2026-02-29 11:50', updatedAt: '2026-04-02 14:12', operator: 'Lin Jing', locked: true, auditLog: [{ ts: '2026-02-29 11:50', operator: 'System', action: 'Created', from: '-', to: 'Pending Verification' }, { ts: '2026-04-02 14:12', operator: 'System', action: 'Status Change', from: 'Verified', to: 'Archived' }] },
    { id: 'L-008', name: 'Air Compressor Lubricant Replacement', sourceType: 'Auxiliary Equipment', scope: 'Scope 1', factorId: 'fv-2026-03', emissionTons: 2.7, status: 'Archived', projectId: 'pj-04', createdAt: '2026-03-30 08:30', updatedAt: '2026-04-01 09:00', operator: 'Xu Hang', locked: true, auditLog: [{ ts: '2026-03-30 08:30', operator: 'System', action: 'Created', from: '-', to: 'Pending Verification' }, { ts: '2026-04-01 09:00', operator: 'System', action: 'Status Change', from: 'Verified', to: 'Archived' }] },
  ],
  factorVersions: [
    { id: 'fv-2025-02', version: 'V1.9', name: '2025 Group Unified Factor', factorValue: 2.74, unit: 'kgCO2e/Nm3', coverage: 80, source: 'Group Annual Report + Third-party Verification', isArchived: true, applicableSources: ['Stationary Combustion', 'Mobile Combustion', 'Logistics Transport', 'Business Travel'], createdAt: '2025-02-14' },
    { id: 'fv-2026-01', version: 'V2.1', name: '2026 Low-Carbon Revision', factorValue: 2.61, unit: 'kgCO2e/Nm3', coverage: 92, source: 'Metering Correction + Supply Chain Revision', isArchived: false, applicableSources: ['Stationary Combustion', 'Waste'], createdAt: '2026-01-16' },
    { id: 'fv-2026-02', version: 'V2.2', name: '2026 Regional Grid Emission Factor', factorValue: 0.543, unit: 'kgCO2e/kWh', coverage: 100, source: 'National Grid Announcement', isArchived: false, applicableSources: ['Purchased Electricity'], createdAt: '2026-02-18' },
    { id: 'fv-2026-03', version: 'V2.3', name: 'Equipment Disaggregation Factor', factorValue: 2.47, unit: 'kgCO2e/L', coverage: 68, source: 'Equipment Records + Maintenance Logs', isArchived: false, applicableSources: ['Auxiliary Equipment'], createdAt: '2026-03-22' },
  ],
  projects: [
    { id: 'pj-01', name: 'Waste Heat Recovery', baselineEmission: 800, annualTarget: 800, actualReduction: 0, linkedLedgerIds: ['L-001', 'L-004'] },
    { id: 'pj-02', name: 'Fleet Electrification', baselineEmission: 620, annualTarget: 620, actualReduction: 0, linkedLedgerIds: ['L-002', 'L-007'] },
    { id: 'pj-03', name: 'Energy Efficiency Optimization', baselineEmission: 900, annualTarget: 900, actualReduction: 0, linkedLedgerIds: ['L-003', 'L-006'] },
    { id: 'pj-04', name: 'Waste Reduction', baselineEmission: 600, annualTarget: 600, actualReduction: 0, linkedLedgerIds: ['L-005', 'L-008'] },
  ],
  verification: {
    id: 'ver-2026-q1', currentStage: 'Application', stages: ['Application', 'Pre-review', 'On-site Verification', 'Rectification Review', 'Conclusion'],
    stageHistory: [{ stage: 'Application', operator: 'System', ts: '2026-04-01 09:00', planned: '2026-04-01', actual: '2026-04-01' }],
    linkedLedgerIds: ['L-001', 'L-002', 'L-003', 'L-004', 'L-005', 'L-006'],
    nonconformities: [
      { id: 'nc-01', description: 'Ledger and disposal certificate differ by 0.3 tons', ledgerId: 'L-006', status: 'Open' },
      { id: 'nc-02', description: 'Forklift fuel registration has duplicate reporting', ledgerId: 'L-002', status: 'Open' },
      { id: 'nc-03', description: 'Supply chain transport missing 2 signed receipts', ledgerId: 'L-005', status: 'Open' },
    ],
  },
  corrections: [
    { id: 'C-001', ledgerId: 'L-002', originalEmission: 10.2, correctedEmission: 8.4, reason: 'Data Error', status: 'Pending Approval', approvalComment: '', createdAt: '2026-04-04 08:50', approver: '', auditLog: [{ ts: '2026-04-04 08:50', operator: 'Liu Hao', action: 'Created', detail: 'Correction created from non-conformity nc-02' }] },
    { id: 'C-002', ledgerId: 'L-004', originalEmission: 28.1, correctedEmission: 25.3, reason: 'Factor Update', status: 'Pending Approval', approvalComment: '', createdAt: '2026-04-05 10:12', approver: '', auditLog: [{ ts: '2026-04-05 10:12', operator: 'Huang Lu', action: 'Created', detail: 'Corrected cooling station peak-valley electricity split' }] },
    { id: 'C-003', ledgerId: 'L-006', originalEmission: 7.9, correctedEmission: 7.6, reason: 'Data Error', status: 'Pending Approval', approvalComment: '', createdAt: '2026-04-05 12:30', approver: '', auditLog: [{ ts: '2026-04-05 12:30', operator: 'Zhou Ying', action: 'Created', detail: 'Correction created from non-conformity nc-01' }] },
  ],
  actionTimeline: [],
}

export function cloneCarbonOpsValue (value) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {}
  }
  return JSON.parse(JSON.stringify(value ?? null))
}

export function formatCarbonTons (value) {
  return `${Number(value || 0).toFixed(1)} tCO2e`
}
export function formatCarbonPercent (value) {
  return `${Math.round(Number(value || 0))}%`
}
export function formatCarbonDate (value) {
  if (!value) {
    return '-'
  }
  const date = new Date(String(value).replace(' ', 'T'))
  if (!Number.isNaN(date.getTime())) {
    return date.toLocaleString('en-US', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
  }
  return String(value)
}
