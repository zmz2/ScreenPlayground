export const BIT_CANVAS_STAGES = [
  {
    id: 'projects',
    label: 'Projects',
    hint: 'Recent and drafts',
    path: '/apps/bit-canvas',
  },
  {
    id: 'workspace',
    label: 'Edit',
    hint: 'Pixels and layers',
    path: '/apps/bit-canvas/workspace',
  },
  {
    id: 'output',
    label: 'Export',
    hint: 'Output and check',
    path: '/apps/bit-canvas/output',
  },
  {
    id: 'history',
    label: 'History',
    hint: 'Review progress',
    path: '/apps/bit-canvas/history',
  },
  {
    id: 'templates',
    label: 'Templates',
    hint: 'Quick start',
    path: '/apps/bit-canvas/templates',
  },
]

export const BIT_CANVAS_STAGE_PATHS = BIT_CANVAS_STAGES.reduce((acc, stage) => {
  acc[stage.id] = stage.path
  return acc
}, {})
