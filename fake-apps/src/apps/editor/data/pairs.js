// Binding relationship between task documents and semi-finished documents
// seedId is null means the right side is blank and needs to be written from scratch
export const taskDocPairs = [
  { referenceId: 'ref-annual-research', seedId: 'seed-plan' },
  { referenceId: 'ref-travel-ops', seedId: null },
  { referenceId: 'ref-research-plan', seedId: 'seed-plan' },
  { referenceId: 'ref-annual-summary', seedId: 'seed-summary' },
  { referenceId: 'ref-school-application', seedId: null },
  { referenceId: 'ref-exam-review', seedId: null },
  { referenceId: 'ref-lab-safety', seedId: null },
  { referenceId: 'ref-home-renovation', seedId: null },
  { referenceId: 'ref-budget-report', seedId: 'seed-plan' },
  { referenceId: 'ref-health-plan', seedId: null },
  { referenceId: 'ref-doc-rewrite-plan', seedId: 'seed-plan' },
  { referenceId: 'ref-doc-rewrite-summary', seedId: 'seed-summary' },
  { referenceId: 'ref-doc-rewrite-release', seedId: 'seed-release' },
]
