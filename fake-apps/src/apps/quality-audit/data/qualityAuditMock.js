function deepClone (value) {
  // Prefer native structuredClone when available; otherwise fall back to a small recursive clone
  // sufficient for our plain mock objects/arrays.
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(value)
  }
  if (Array.isArray(value)) {
    return value.map(item => deepClone(item))
  }
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = deepClone(v)
    }
    return out
  }
  return value
}

function pad2 (n) {
  return String(n).padStart(2, '0')
}

export function qaStamp (date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  const mm = pad2(d.getMonth() + 1)
  const dd = pad2(d.getDate())
  const hh = pad2(d.getHours())
  const mi = pad2(d.getMinutes())
  return `${mm}-${dd} ${hh}:${mi}`
}

export function qaDate (date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  const yyyy = d.getFullYear()
  const mm = pad2(d.getMonth() + 1)
  const dd = pad2(d.getDate())
  return `${yyyy}-${mm}-${dd}`
}

export function cloneQualityAuditValue (value) {
  return deepClone(value)
}

export const qualityAuditNavItems = [
  { id: 'index', label: 'Overview', note: 'Batch, Risk & Decision Entry', path: '/apps/quality-audit' },
  { id: 'inspection', label: 'Inspection Checklist', note: 'Record inspection results by process', path: '/apps/quality-audit/inspection' },
  { id: 'nonconformity', label: 'NC Registration', note: 'Issue registration & status advancement', path: '/apps/quality-audit/nonconformity' },
  { id: 'corrective-action', label: 'CA Follow-up', note: 'Plan, extension & verification closure', path: '/apps/quality-audit/corrective-action' },
  { id: 'evidence-archive', label: 'Evidence Center', note: 'Search, preview & link', path: '/apps/quality-audit/evidence-archive' },
  { id: 'release-decision', label: 'Release Decision', note: 'Gate verification & approval records', path: '/apps/quality-audit/release-decision' },
  { id: 'spc', label: 'SPC Process Control', note: 'Control charts & process capability index', path: '/apps/quality-audit/spc' },
  { id: 'supplier', label: 'Supplier Management', note: 'Performance, rating & SCAR', path: '/apps/quality-audit/supplier' },
  { id: 'complaint', label: 'Complaint Management', note: 'Complaint handling & tracking', path: '/apps/quality-audit/complaint' },
]

export const qualityAuditSeed = {
  orgName: 'Qiming Manufacturing',
  siteName: 'East China Plant 2',
  productLine: 'BlueLine A3',
  refreshedAt: qaStamp(new Date(Date.now() - 1000 * 60 * 18)),
  batchLabel: 'LOT-2026-0406-A',
  inspections: [{
    id: 'insp-01',
    title: 'Incoming Inspection',
    lot: 'LOT-2026-0406-A',
    station: 'IQC',
    date: qaDate(new Date()),
    inspector: 'Li Qian',
    status: 'In Progress',
    checklist: [
      {
        id: 'ci-01',
        area: 'Appearance',
        checkpoint: 'Package Integrity',
        requirement: 'No damage, no moisture, seal intact',
        result: 'PASS',
        remark: '',
        evidenceIds: ['ev-01'],
      },
      {
        id: 'ci-02',
        area: 'Labeling',
        checkpoint: 'Lot Marking',
        requirement: 'Lot number matches document, QR code scannable',
        result: 'PASS',
        remark: '',
        evidenceIds: [],
      },
      {
        id: 'ci-03',
        area: 'Dimension',
        checkpoint: 'Critical Dimension A',
        requirement: '5.00mm ± 0.05mm',
        result: 'FAIL',
        remark: '2/10 samples out of tolerance (5.08mm)',
        evidenceIds: ['ev-02'],
      },
      {
        id: 'ci-04',
        area: 'Documentation',
        checkpoint: 'Certificate/Material Cert',
        requirement: 'Documents complete, version 2026-Q1',
        result: 'NA',
        remark: 'Supplier switched to system push, no paper documents',
        evidenceIds: ['ev-03'],
      },
    ],
  },
  {
    id: 'insp-02',
    title: 'In-Process Inspection',
    lot: 'LOT-2026-0406-A',
    station: 'IPQC',
    date: qaDate(new Date()),
    inspector: 'Zhou Yu',
    status: 'Pending',
    checklist: [
      {
        id: 'ci-05',
        area: 'Tooling',
        checkpoint: 'Fixture Positioning',
        requirement: 'Fixture pins secure, deviation <= 0.2mm',
        result: 'PASS',
        remark: '',
        evidenceIds: [],
      },
      {
        id: 'ci-06',
        area: 'Parameters',
        checkpoint: 'Torque Setting',
        requirement: 'Torque set to 2.8N·m, records traceable',
        result: 'PASS',
        remark: '',
        evidenceIds: [],
      },
    ],
  },
  ],
  nonconformities: [
    {
      id: 'nc-01',
      code: 'NC-2026-041-001',
      title: 'Critical Dimension A Out of Tolerance',
      sourceInspectionId: 'insp-01',
      checklistItemId: 'ci-03',
      severity: 'Major',
      status: 'Submitted',
      owner: 'Wang Kai',
      dueDate: qaDate(new Date(Date.now() + 1000 * 60 * 60 * 24 * 2)),
      clause: 'Inspection Spec IQC-STD-07',
      description: 'Sampling found critical dimension A exceeds upper limit, risk of assembly interference.',
      disposition: 'Corrective Action',
      evidenceIds: ['ev-02'],
      correctiveActionId: 'ca-01',
      timeline: [
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 50)), title: 'Registered', note: 'Auto-generated draft from IQC inspection.' },
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 35)), title: 'Submitted', note: 'Assigned to owner with due date set.' },
      ],
    },
    {
      id: 'nc-02',
      code: 'NC-2026-041-002',
      title: 'Document Version Inconsistency',
      sourceInspectionId: 'insp-01',
      checklistItemId: 'ci-04',
      severity: 'Minor',
      status: 'Correcting',
      owner: 'Liu Jia',
      dueDate: qaDate(new Date(Date.now() + 1000 * 60 * 60 * 24 * 4)),
      clause: 'Document Control DC-04',
      description: 'Supplier switched to system push, site not synced to latest version.',
      disposition: 'Corrective Action',
      evidenceIds: ['ev-03'],
      correctiveActionId: 'ca-02',
      timeline: [
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 180)), title: 'Registered', note: 'Added by inspector.' },
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 160)), title: 'Submitted', note: 'Coordinating with procurement and supplier.' },
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 120)), title: 'Correcting', note: 'Waiting for supplier to resend documents and screenshots.' },
      ],
    },
  ],
  correctiveActions: [
    {
      id: 'ca-01',
      ncId: 'nc-01',
      plan: 'Quarantine inventory and retest; require supplier to provide process capability analysis and corrective actions; initiate return if necessary.',
      tasks: [
        { id: 't-01', title: 'Quarantine inventory and label', owner: 'Warehouse', dueDate: qaDate(new Date()), status: 'Completed' },
        { id: 't-02', title: 'Resample 30 pcs and generate report', owner: 'IQC', dueDate: qaDate(new Date(Date.now() + 1000 * 60 * 60 * 24)), status: 'In Progress' },
        { id: 't-03', title: 'Supplier 8D Report', owner: 'Procurement', dueDate: qaDate(new Date(Date.now() + 1000 * 60 * 60 * 24 * 3)), status: 'Pending' },
      ],
      extensions: [
        { id: 'ex-01', requestedAt: qaStamp(new Date(Date.now() - 1000 * 60 * 15)), days: 1, reason: 'Waiting for supplier measurement data', status: 'Pending Approval' },
      ],
      verification: { result: 'Unverified', verifier: '', verifiedAt: '', note: '', evidenceIds: [] },
    },
    {
      id: 'ca-02',
      ncId: 'nc-02',
      plan: 'Update document control process; supplement electronic certificate screenshots; train inspectors on retrieval procedures.',
      tasks: [
        { id: 't-04', title: 'Supplement system push document screenshots', owner: 'Supplier', dueDate: qaDate(new Date(Date.now() + 1000 * 60 * 60 * 24 * 2)), status: 'In Progress' },
        { id: 't-05', title: 'Update and publish Document Control SOP', owner: 'Quality System', dueDate: qaDate(new Date(Date.now() + 1000 * 60 * 60 * 24 * 5)), status: 'Pending' },
      ],
      extensions: [],
      verification: { result: 'Unverified', verifier: '', verifiedAt: '', note: '', evidenceIds: [] },
    },
  ],
  evidences: [
    {
      id: 'ev-01',
      name: 'Incoming Package Seal Photo.jpg',
      type: 'image',
      tags: ['Incoming', 'Appearance', 'Seal'],
      uploadedAt: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 3)),
      source: 'Phone Photo',
      relatedInspectionId: 'insp-01',
      relatedNcIds: [],
    },
    {
      id: 'ev-02',
      name: 'Dimension A Measurement Record.pdf',
      type: 'pdf',
      tags: ['Dimension', 'Measurement', 'IQC'],
      uploadedAt: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 2)),
      source: 'Caliper Export',
      relatedInspectionId: 'insp-01',
      relatedNcIds: ['nc-01'],
    },
    {
      id: 'ev-03',
      name: 'Supplier System Push Screenshot.png',
      type: 'image',
      tags: ['Document', 'Supplier', 'System'],
      uploadedAt: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 5)),
      source: 'Email Attachment',
      relatedInspectionId: 'insp-01',
      relatedNcIds: ['nc-02'],
    },
    {
      id: 'ev-04',
      name: 'Resample Results.csv',
      type: 'log',
      tags: ['Resample', 'Data'],
      uploadedAt: qaStamp(new Date(Date.now() - 1000 * 60 * 38)),
      source: 'Inspection System Export',
      relatedInspectionId: 'insp-01',
      relatedNcIds: ['nc-01'],
    },
  ],
  spcData: [
    {
      id: 'spc-01',
      characteristic: 'Critical Dimension A',
      unit: 'mm',
      target: 5,
      usL: 5.05,
      lsl: 4.95,
      samples: [
        { id: 's-01', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 8)), values: [5.01, 4.99, 5.02, 4.98, 5] },
        { id: 's-02', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 7)), values: [5.03, 5.01, 5.04, 4.97, 5.02] },
        { id: 's-03', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 6)), values: [5, 5.02, 4.98, 5.01, 4.99] },
        { id: 's-04', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 5)), values: [5.04, 5.06, 5.03, 5.05, 5.07] },
        { id: 's-05', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 4)), values: [4.99, 5, 5.01, 4.98, 5.02] },
        { id: 's-06', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 3)), values: [5.01, 5.03, 5, 5.02, 4.99] },
        { id: 's-07', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 2)), values: [5.02, 5.01, 5.03, 5, 5.01] },
        { id: 's-08', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 1)), values: [5, 4.99, 5.01, 5.02, 5] },
      ],
    },
    {
      id: 'spc-02',
      characteristic: 'Torque Setting',
      unit: 'N·m',
      target: 2.8,
      usL: 3,
      lsl: 2.6,
      samples: [
        { id: 's-09', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 6)), values: [2.81, 2.79, 2.82, 2.78, 2.8] },
        { id: 's-10', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 5)), values: [2.83, 2.81, 2.84, 2.8, 2.82] },
        { id: 's-11', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 4)), values: [2.79, 2.8, 2.78, 2.81, 2.77] },
        { id: 's-12', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 3)), values: [2.82, 2.84, 2.81, 2.83, 2.8] },
        { id: 's-13', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 2)), values: [2.8, 2.79, 2.81, 2.82, 2.8] },
        { id: 's-14', timestamp: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 1)), values: [2.81, 2.8, 2.82, 2.79, 2.81] },
      ],
    },
  ],
  suppliers: [
    {
      id: 'sup-01',
      code: 'SUP-001',
      name: 'Jinggong Parts Co., Ltd.',
      category: 'Machining',
      contact: 'Manager Zhang',
      phone: '138-0000-1001',
      rating: 'A',
      score: 92,
      metrics: {
        quality: 95,
        delivery: 88,
        cost: 90,
        service: 95,
      },
      history: [
        { date: qaDate(new Date(Date.now() - 1000 * 60 * 60 * 24 * 7)), event: 'Incoming Inspection', result: 'Pass', detail: 'Dimension A out of tolerance 2/10' },
        { date: qaDate(new Date(Date.now() - 1000 * 60 * 60 * 24 * 14)), event: 'SCAR Closed', result: 'Passed', detail: '8D report submitted' },
      ],
    },
    {
      id: 'sup-02',
      code: 'SUP-002',
      name: 'Hengda Materials Technology',
      category: 'Raw Materials',
      contact: 'Supervisor Li',
      phone: '138-0000-1002',
      rating: 'B',
      score: 78,
      metrics: {
        quality: 75,
        delivery: 82,
        cost: 85,
        service: 70,
      },
      history: [
        { date: qaDate(new Date(Date.now() - 1000 * 60 * 60 * 24 * 3)), event: 'Incoming Inspection', result: 'Fail', detail: 'Material cert version inconsistency' },
        { date: qaDate(new Date(Date.now() - 1000 * 60 * 60 * 24 * 10)), event: 'SCAR Opened', result: 'In Progress', detail: 'Waiting for document resend' },
      ],
    },
    {
      id: 'sup-03',
      code: 'SUP-003',
      name: 'Dongfang Sealing Factory',
      category: 'Sealing Parts',
      contact: 'Director Wang',
      phone: '138-0000-1003',
      rating: 'A',
      score: 88,
      metrics: {
        quality: 90,
        delivery: 85,
        cost: 88,
        service: 90,
      },
      history: [
        { date: qaDate(new Date(Date.now() - 1000 * 60 * 60 * 24 * 5)), event: 'Incoming Inspection', result: 'Pass', detail: 'All within spec' },
      ],
    },
  ],
  complaints: [
    {
      id: 'comp-01',
      code: 'COMP-2026-041-001',
      customer: 'Huachen Auto',
      product: 'A3-Blue Valve',
      lot: 'LOT-2026-0401-B',
      category: 'Dimension Deviation',
      severity: 'Major',
      status: 'In Progress',
      receivedAt: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 48)),
      description: 'Valve body dimension out of tolerance found during assembly, causing seal failure.',
      handler: 'Liu Jia',
      dueDate: qaDate(new Date(Date.now() + 1000 * 60 * 60 * 24 * 5)),
      ncId: 'nc-01',
      timeline: [
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 48)), title: 'Registered', note: 'Customer reported dimension deviation' },
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 24)), title: 'Assigned', note: 'Assigned to Liu Jia for handling' },
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 12)), title: 'Investigation', note: 'Linked to internal NC-01 for root cause analysis' },
      ],
    },
    {
      id: 'comp-02',
      code: 'COMP-2026-040-002',
      customer: 'Dongfeng Machinery',
      product: 'A3-Blue Valve',
      lot: 'LOT-2026-0328-A',
      category: 'Documentation Issue',
      severity: 'Minor',
      status: 'Closed',
      receivedAt: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 168)),
      description: 'Material cert document missing from shipment.',
      handler: 'Zhou Yu',
      dueDate: qaDate(new Date(Date.now() - 1000 * 60 * 60 * 24 * 2)),
      ncId: 'nc-02',
      timeline: [
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 168)), title: 'Registered', note: 'Customer complained about missing document' },
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 120)), title: 'Handling', note: 'Resent document and apologized' },
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 60 * 72)), title: 'Closed', note: 'Customer confirmed receipt of documents' },
      ],
    },
  ],
  releases: [
    {
      id: 'rel-01',
      lot: 'LOT-2026-0406-A',
      product: 'A3-Blue Valve',
      requestedBy: 'Production Planning',
      requestedAt: qaStamp(new Date(Date.now() - 1000 * 60 * 22)),
      status: 'Draft',
      approvers: ['Quality Manager', 'Process Owner'],
      decision: { result: 'Pending', decidedAt: '', decider: '', comment: '' },
      override: { enabled: false, reason: '', approver: '' },
      trail: [
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 22)), title: 'Created Release Request', note: 'Initiated by Production Planning' },
      ],
    },
    {
      id: 'rel-02',
      lot: 'LOT-2026-0401-B',
      product: 'A3-Blue Valve',
      requestedBy: 'Production Planning',
      requestedAt: qaStamp(new Date(Date.now() - 1000 * 60 * 240)),
      status: 'In Approval',
      approvers: ['Quality Manager', 'Customer Representative'],
      decision: { result: 'Pending', decidedAt: '', decider: '', comment: '' },
      override: { enabled: true, reason: 'Minor NC risk accepted, evidence supplemented', approver: 'Quality Manager' },
      trail: [
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 240)), title: 'Created Release Request', note: 'Batch completed all inspections' },
        { time: qaStamp(new Date(Date.now() - 1000 * 60 * 220)), title: 'Submitted for Approval', note: 'Entered approval process' },
      ],
    },
  ],
}
