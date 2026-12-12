import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let cachedWorkspace = null

const STAGE_DEFINITIONS = [
  { id: 'collect', label: 'Collection', tone: 'safe', actor: 'Collector', next: 'Receive' },
  { id: 'receive', label: 'Receive', tone: 'safe', actor: 'Receiver', next: 'Prepare' },
  { id: 'prepare', label: 'Prepare', tone: 'safe', actor: 'Preparer', next: 'Allocate' },
  { id: 'dispatch', label: 'Allocate', tone: 'warning', actor: 'Allocator', next: 'Test' },
  { id: 'test', label: 'Test', tone: 'warning', actor: 'Tester', next: 'Audit' },
  { id: 'audit', label: 'Audit', tone: 'warning', actor: 'Auditor', next: 'Store' },
  { id: 'store', label: 'Store', tone: 'safe', actor: 'Custodian', next: 'Destroy' },
  { id: 'destroy', label: 'Destroy', tone: 'danger', actor: 'Destroyer', next: 'End' },
]

const RESULT_OPTIONS = ['Normal', 'Out of Control']
const REVIEW_ACTIONS = ['Confirm Valid', 'Suggest Retest', 'Mark Invalid']
const DESTROY_STEPS = ['Apply', 'Approve', 'Execute', 'Witness', 'Record']

const PATIENT_NAME_POOL = [
  'James Wilson', 'Mary Johnson', 'Robert Brown', 'Patricia Davis', 'Michael Miller',
  'Linda Garcia', 'William Martinez', 'Elizabeth Anderson', 'David Taylor', 'Barbara Thomas',
  'Richard Jackson', 'Susan White', 'Joseph Harris', 'Jessica Martin', 'Thomas Thompson',
  'Sarah Robinson', 'Charles Clark', 'Karen Lewis', 'Daniel Lee', 'Nancy Walker',
  'Matthew Hall', 'Betty Allen', 'Anthony Young', 'Sandra King', 'Mark Wright',
  'Donna Scott', 'Steven Green', 'Carol Baker', 'Paul Adams', 'Helen Nelson',
]

const SPECIMEN_TYPES = ['EDTA Whole Blood', 'Serum', 'Urine', 'Throat Swab', 'Plasma', 'Tissue Block', 'Cerebrospinal Fluid', 'Synovial Fluid']
const DEPARTMENTS = ['Outpatient Blood Collection', 'Endocrinology', 'Nephrology', 'Infectious Disease', 'Emergency', 'Pathology', 'Cardiology', 'Oncology']
const PRIORITIES = ['Routine', 'High Priority', 'Urgent']

const ASSAY_PANELS = ['Infectious Disease Screening Panel', 'Tumor Marker Review', 'Complete Blood Count', 'Lipid Profile', 'Thyroid Function Panel', 'Liver Function Panel', 'Kidney Function Panel', 'Cardiac Enzyme Panel']
const INSTRUMENTS = ['Fully Automated Immunoassay Analyzer', 'Biochemistry Analysis Module', 'Hematology Analyzer', 'Automated Chemistry Analyzer', 'Immunoassay System']

function clone (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function makeId (prefix = 'lab') {
  return `${prefix}-${Date.now()}-${randomInt(10_000, 99_999, sessionRng).toString(16).slice(0, 6)}`
}

function nowText (ts = Date.now()) {
  return new Date(ts).toLocaleString('en-US', { hour12: false })
}

function formatOffset (minutes = 0) {
  return nowText(Date.now() - minutes * 60 * 1000)
}

function buildChain (stageLabel = 'Collection', note = '') {
  const stageIndex = Math.max(0, STAGE_DEFINITIONS.findIndex(item => item.label === stageLabel))
  return STAGE_DEFINITIONS.slice(0, stageIndex + 1).map((stage, index) => ({
    id: makeId(`chain-${index}`),
    stage: stage.label,
    label: stage.label,
    tone: stage.tone,
    actor: stage.actor,
    time: formatOffset(120 - index * 18),
    note: index === stageIndex ? note : `${stage.label} node registered.`,
    status: index < stageIndex ? 'done' : (index === stageIndex ? 'current' : 'pending'),
  }))
}

function buildSample ({
  code,
  specimenType,
  patient,
  department,
  stage,
  batchNo = '',
  qcStatus = 'Normal',
  reviewStatus = 'Pending Review',
  destructionStatus = 'Not Applied',
  priority = 'Routine',
  note = '',
}) {
  const stageIndex = Math.max(0, STAGE_DEFINITIONS.findIndex(item => item.label === stage))
  return {
    id: makeId('sample'),
    code,
    specimenType,
    patient,
    department,
    priority,
    stage,
    stageIndex,
    batchNo,
    qcStatus,
    reviewStatus,
    destructionStatus,
    note,
    signedBy: {
      from: '',
      to: '',
    },
    chain: buildChain(stage, note || `${stage} node completed.`),
    flagged: qcStatus === 'Out of Control' || reviewStatus !== 'Pending Review',
    batchId: batchNo ? batchNo : '',
    reviewId: '',
    destructionId: '',
    closed: stage === 'Destroy',
  }
}

function buildReview ({
  sampleId,
  sampleCode,
  batchNo,
  issue,
  source = 'Batch QC',
  suggestedAction = 'Confirm Valid',
  status = 'Pending Review',
}) {
  return {
    id: makeId('review'),
    sampleId,
    sampleCode,
    batchNo,
    issue,
    source,
    suggestedAction,
    status,
    reviewer: '',
    decidedAt: '',
    note: '',
  }
}

function buildDestruction ({
  sampleId,
  sampleCode,
  applicant,
  reason,
  status = 'Applying',
}) {
  return {
    id: makeId('destroy'),
    sampleId,
    sampleCode,
    applicant,
    approver: '',
    executor: '',
    witness: '',
    recorder: '',
    reason,
    status,
    createdAt: nowText(),
    approvedAt: '',
    executedAt: '',
    witnessedAt: '',
    recordedAt: '',
    note: '',
  }
}

// Build guaranteed precondition samples/batches/reviews/destructions required
// by the task templates in config/rl-apps/lab-trace.json. These ensure every
// reset guarantee is satisfied deterministically regardless of random seeding.
function buildGuaranteedPreconditions () {
  const samples = []
  const batches = []
  const reviewQueue = []
  const destructions = []

  // 1. Collection sample (easy__001, medium__001)
  samples.push(buildSample({
    code: 'LT-COL-001', specimenType: 'Serum', patient: 'Col Patient', department: 'QA',
    stage: 'Collection', priority: 'Routine', note: 'Collection stage sample.',
  }))

  // 2. Receive sample (medium__005)
  samples.push(buildSample({
    code: 'LT-RCV-001', specimenType: 'Plasma', patient: 'Rcv Patient', department: 'QA',
    stage: 'Receive', priority: 'Routine', note: 'Receive stage sample.',
  }))

  // 3. Prepare sample (medium__006)
  samples.push(buildSample({
    code: 'LT-PREP-001', specimenType: 'Urine', patient: 'Prep Patient', department: 'QA',
    stage: 'Prepare', priority: 'Routine', note: 'Prepare stage sample.',
  }))

  // 4. Two Allocate samples WITHOUT batches (medium__003)
  samples.push(buildSample({
    code: 'LT-ALLOC-001', specimenType: 'EDTA Whole Blood', patient: 'Alloc Patient 1', department: 'QA',
    stage: 'Allocate', batchNo: '', priority: 'Routine', note: 'Allocate stage sample without batch.',
  }))
  samples.push(buildSample({
    code: 'LT-ALLOC-002', specimenType: 'Throat Swab', patient: 'Alloc Patient 2', department: 'QA',
    stage: 'Allocate', batchNo: '', priority: 'Routine', note: 'Allocate stage sample without batch.',
  }))

  // 5. Pending Entry batch with 3 Test samples (easy__002 largest batch, medium__004, medium__007)
  const testSamples = []
  for (let i = 1; i <= 3; i++) {
    const ts = buildSample({
      code: `LT-TEST-${String(i).padStart(3, '0')}`, specimenType: 'Serum',
      patient: `Test Patient ${i}`, department: 'QA',
      stage: 'Test', batchNo: 'B-BIG-001', qcStatus: 'Pending Entry', reviewStatus: 'Pending Review',
      priority: 'Routine', note: 'Test stage sample in pending entry batch.',
    })
    testSamples.push(ts)
    samples.push(ts)
  }
  const bigBatch = {
    id: makeId('batch'), batchNo: 'B-BIG-001', sampleIds: testSamples.map(s => s.id),
    assay: 'Complete Blood Count', instrument: 'Hematology Analyzer', operator: 'Pending Entry',
    qcStatus: 'Pending Entry', controlStatus: 'Pending Entry', resultText: '', recordedAt: '',
    note: 'Pending entry batch with multiple samples.', status: 'Pending Entry', reviewId: '',
  }
  batches.push(bigBatch)
  for (const ts of testSamples) { ts.batchId = bigBatch.id }

  // 6. Audit sample with pending Normal review (medium__008, easy__006)
  const auditSample = buildSample({
    code: 'LT-AUDIT-001', specimenType: 'Serum', patient: 'Audit Patient', department: 'QA',
    stage: 'Audit', batchNo: 'B-AUDIT-001', qcStatus: 'Normal', reviewStatus: 'Pending Review',
    priority: 'Routine', note: 'Audit stage sample with normal QC.',
  })
  samples.push(auditSample)
  const auditBatch = {
    id: makeId('batch'), batchNo: 'B-AUDIT-001', sampleIds: [auditSample.id],
    assay: 'Lipid Profile', instrument: 'Biochemistry Analysis Module', operator: 'Audit Operator',
    qcStatus: 'Normal', controlStatus: 'Normal', resultText: 'Results ready, pending audit confirmation.',
    recordedAt: nowText(), note: 'Normal batch pending audit review.', status: 'Pending Audit', reviewId: '',
  }
  batches.push(auditBatch)
  auditSample.batchId = auditBatch.id
  const normalReview = buildReview({
    sampleId: auditSample.id, sampleCode: auditSample.code, batchNo: auditBatch.batchNo,
    issue: 'Batch testing completed normally, pending review confirmation.',
    source: 'Batch Testing', suggestedAction: 'Confirm Valid', status: 'Pending Review',
  })
  auditSample.reviewId = normalReview.id
  reviewQueue.push(normalReview)

  // 7. OOC pending review with Suggest Retest (medium__002)
  const oocSample = buildSample({
    code: 'LT-OOC-001', specimenType: 'Serum', patient: 'OOC Patient', department: 'QA',
    stage: 'Audit', batchNo: 'B-OOC-001', qcStatus: 'Out of Control', reviewStatus: 'Anomaly Review',
    priority: 'High Priority', note: 'Audit stage sample with out-of-control QC.',
  })
  samples.push(oocSample)
  const oocBatch = {
    id: makeId('batch'), batchNo: 'B-OOC-001', sampleIds: [oocSample.id],
    assay: 'Thyroid Function Panel', instrument: 'Fully Automated Immunoassay Analyzer', operator: 'OOC Operator',
    qcStatus: 'Out of Control', controlStatus: 'Out of Control', resultText: 'Control out of control, reporting paused.',
    recordedAt: nowText(), note: 'Abnormal batch triggering review queue.', status: 'Abnormal', reviewId: '',
  }
  batches.push(oocBatch)
  oocSample.batchId = oocBatch.id
  oocSample.flagged = true
  const oocReview = buildReview({
    sampleId: oocSample.id, sampleCode: oocSample.code, batchNo: oocBatch.batchNo,
    issue: 'Batch QC out of control, anomaly review needed.',
    source: 'Batch Testing', suggestedAction: 'Suggest Retest', status: 'Pending Review',
  })
  oocSample.reviewId = oocReview.id
  reviewQueue.push(oocReview)

  // 8. Store sample WITHOUT destruction (easy__004, hard__001, hard__004)
  const storeSample = buildSample({
    code: 'LT-STORE-001', specimenType: 'Tissue Block', patient: 'Store Patient', department: 'Pathology',
    stage: 'Store', batchNo: 'B-STORE-001', qcStatus: 'Normal', reviewStatus: 'Confirmed',
    destructionStatus: 'Pending Application', priority: 'Routine', note: 'Store stage sample without destruction.',
  })
  samples.push(storeSample)
  const storeBatch = {
    id: makeId('batch'), batchNo: 'B-STORE-001', sampleIds: [storeSample.id],
    assay: 'Pathology Review', instrument: 'Automated Chemistry Analyzer', operator: 'Store Operator',
    qcStatus: 'Normal', controlStatus: 'Normal', resultText: 'Results confirmed, sample in storage.',
    recordedAt: nowText(), note: 'Normal batch, sample stored.', status: 'Pending Audit', reviewId: '',
  }
  batches.push(storeBatch)
  storeSample.batchId = storeBatch.id

  // 9. Approving destruction (hard__005)
  const destSample = buildSample({
    code: 'LT-DEST-001', specimenType: 'Cerebrospinal Fluid', patient: 'Dest Patient', department: 'Neurology',
    stage: 'Store', batchNo: 'B-DEST-001', qcStatus: 'Normal', reviewStatus: 'Confirmed',
    destructionStatus: 'Approving', priority: 'Routine', note: 'Store stage sample with approving destruction.',
  })
  samples.push(destSample)
  const destBatch = {
    id: makeId('batch'), batchNo: 'B-DEST-001', sampleIds: [destSample.id],
    assay: 'Cardiac Enzyme Panel', instrument: 'Immunoassay System', operator: 'Dest Operator',
    qcStatus: 'Normal', controlStatus: 'Normal', resultText: 'Results confirmed, sample in storage.',
    recordedAt: nowText(), note: 'Normal batch, sample stored pending destruction.', status: 'Pending Audit', reviewId: '',
  }
  batches.push(destBatch)
  destSample.batchId = destBatch.id
  const dest = buildDestruction({
    sampleId: destSample.id, sampleCode: destSample.code,
    applicant: 'SetupApp', reason: 'Storage period exceeded, entering destruction closure.', status: 'Approving',
  })
  dest.approver = 'SetupApprover'
  dest.approvedAt = nowText()
  destructions.push(dest)
  destSample.destructionId = dest.id

  return { samples, batches, reviewQueue, destructions }
}

function buildWorkspace () {
  // Large pool of sample data - randomly select 8-12 samples
  const sampleCount = randomInt(8, 12, sessionRng)
  const shuffledPatients = shuffleByRng([...PATIENT_NAME_POOL], sessionRng).slice(0, sampleCount)
  const shuffledSpecimens = shuffleByRng([...SPECIMEN_TYPES], sessionRng)
  const shuffledDepts = shuffleByRng([...DEPARTMENTS], sessionRng)
  const shuffledPriorities = shuffleByRng([...PRIORITIES], sessionRng)

  const samples = []
  for (let i = 0; i < sampleCount; i++) {
    const stageIndex = randomInt(0, STAGE_DEFINITIONS.length - 1, sessionRng)
    const stage = STAGE_DEFINITIONS[stageIndex].label
    const hasBatch = stageIndex >= 3 && sessionRng() > 0.3
    const qcStatus = sessionRng() > 0.8 ? 'Out of Control' : 'Normal'
    const reviewStatus = qcStatus === 'Out of Control' ? 'Pending Review' : 'Pending Review'
    const destructionStatus = stage === 'Store' ? 'Pending Application' : 'Not Applied'

    samples.push(buildSample({
      code: `LT-${260_000 + randomInt(100, 999, sessionRng)}-${String(i + 1).padStart(2, '0')}`,
      specimenType: shuffledSpecimens[i % shuffledSpecimens.length],
      patient: shuffledPatients[i],
      department: shuffledDepts[i % shuffledDepts.length],
      stage,
      priority: shuffledPriorities[i % shuffledPriorities.length],
      batchNo: hasBatch ? `B-${260_000 + randomInt(100, 999, sessionRng)}-${String(randomInt(1, 10, sessionRng)).padStart(2, '0')}` : '',
      qcStatus,
      reviewStatus,
      destructionStatus,
      note: `Sample ${i + 1} in ${stage} stage.`,
    }))
  }

  // Review queue from QC outliers
  const qcOutliers = samples.filter(s => s.qcStatus === 'Out of Control')
  const reviewQueue = qcOutliers.map(sample => buildReview({
    sampleId: sample.id,
    sampleCode: sample.code,
    batchNo: sample.batchNo || 'N/A',
    issue: 'QC parameter deviation detected.',
    suggestedAction: pickByRng(REVIEW_ACTIONS, sessionRng),
  }))

  // Destructions from stored samples — all at 'Applying' status so the only
  // 'Approving' destruction (which requires an approver) is the guaranteed one
  // from buildGuaranteedPreconditions(). This prevents hard__005 from picking
  // a random 'Approving' destruction that has no approver set.
  const storedSamples = samples.filter(s => s.stage === 'Store')
  const destructions = storedSamples.map(sample => buildDestruction({
    sampleId: sample.id,
    sampleCode: sample.code,
    applicant: pickByRng(['Zhao Custodian', 'Wang Custodian', 'Li Custodian'], sessionRng),
    reason: 'Storage period exceeded, entering destruction closure.',
    status: 'Applying',
  }))

  // Generate batches
  const batches = []
  const batchedSamples = samples.filter(s => s.batchNo)
  const batchMap = new Map()
  for (const s of batchedSamples) {
    if (!batchMap.has(s.batchNo)) {
      batchMap.set(s.batchNo, [])
    }
    batchMap.get(s.batchNo).push(s)
  }
  for (const [batchNo, batchSamples] of batchMap.entries()) {
    const assay = pickByRng(ASSAY_PANELS, sessionRng)
    const instrument = pickByRng(INSTRUMENTS, sessionRng)
    const qcStatus = batchSamples.some(s => s.qcStatus === 'Out of Control') ? 'Out of Control' : 'Normal'
    batches.push({
      id: makeId('batch'),
      batchNo,
      sampleIds: batchSamples.map(s => s.id),
      assay,
      instrument,
      operator: pickByRng(['Li Tester', 'Wang Tester', 'Zhang Tester'], sessionRng),
      qcStatus,
      controlStatus: qcStatus,
      resultText: qcStatus === 'Normal' ? 'Results ready, pending audit confirmation.' : 'Control material abnormal, reporting paused.',
      recordedAt: nowText(Date.now() - randomInt(10, 120, sessionRng) * 60 * 1000),
      note: qcStatus === 'Normal' ? 'Normal batch, entering audit node.' : 'Abnormal batch, triggering review queue.',
      status: qcStatus === 'Normal' ? 'Completed' : 'Abnormal',
    })
  }

  // Merge guaranteed preconditions (deterministic) with random background data
  const guaranteed = buildGuaranteedPreconditions()
  samples.push(...guaranteed.samples)
  batches.push(...guaranteed.batches)
  reviewQueue.push(...guaranteed.reviewQueue)
  destructions.push(...guaranteed.destructions)

  return {
    workspaceName: 'Lab Sample Chain',
    workspaceNote: 'Local mock demo, covering full closed loop from collection to destruction.',
    sessionTag: `LAB-${randomInt(100_000, 999_999, sessionRng)}`,
    samples,
    batches,
    reviewQueue,
    destructions,
    activityLog: [
      {
        id: makeId('activity'),
        time: nowText(Date.now() - 18 * 60 * 1000),
        title: `Batch ${batches[0]?.batchNo || 'B-001'} status update`,
        detail: qcOutliers.length > 0 ? 'Out of control QC transferred to review queue.' : 'All batches within normal parameters.',
        tone: qcOutliers.length > 0 ? 'danger' : 'safe',
      },
      {
        id: makeId('activity'),
        time: nowText(Date.now() - 42 * 60 * 1000),
        title: 'Sample processing summary',
        detail: `${samples.length} samples currently in chain.`,
        tone: 'safe',
      },
    ],
    reviewActions: REVIEW_ACTIONS,
    batchQcOptions: RESULT_OPTIONS,
    destructionSteps: DESTROY_STEPS,
    stageDefinitions: STAGE_DEFINITIONS,
  }
}

export function fetchLabTraceWorkspace () {
  if (!cachedWorkspace) {
    cachedWorkspace = buildWorkspace()
  }
  return Promise.resolve(clone(cachedWorkspace))
}

export function resetLabTraceWorkspaceSnapshot () {
  cachedWorkspace = buildWorkspace()
  return clone(cachedWorkspace)
}

export { RESULT_OPTIONS as batchQcOptions, DESTROY_STEPS as destructionSteps, REVIEW_ACTIONS as reviewActions, STAGE_DEFINITIONS as stageDefinitions }
