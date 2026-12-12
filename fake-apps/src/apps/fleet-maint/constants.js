export const FLEET_NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', hint: 'Overview & Alerts', path: '/apps/fleet-maint', badge: '01' },
  { key: 'health', label: 'Health Score', hint: 'Vehicles & Faults', path: '/apps/fleet-maint/health', badge: '02' },
  { key: 'schedule', label: 'Maintenance Schedule', hint: 'Calendar & Tasks', path: '/apps/fleet-maint/schedule', badge: '03' },
  { key: 'downtime', label: 'Downtime Follow-up', hint: 'Process Closure', path: '/apps/fleet-maint/downtime', badge: '04' },
  { key: 'parts', label: 'Parts Lifespan', hint: 'Alerts & Linkage', path: '/apps/fleet-maint/parts', badge: '05' },
]

export const FLEET_SCORE_BANDS = [
  { min: 85, tone: 'green', label: 'Healthy' },
  { min: 70, tone: 'blue', label: 'Stable' },
  { min: 50, tone: 'yellow', label: 'Attention' },
  { min: 0, tone: 'red', label: 'High Risk' },
]

export const FLEET_STATUS_FLOW = ['Pending Repair', 'In Repair', 'Pending Acceptance', 'Pending Return', 'Returned to Service']

export const FLEET_TASK_TYPES = [
  'Level 1 Maintenance',
  'Level 2 Maintenance',
  'Fault Repair',
  'Tire Inspection',
  'Brake Inspection',
  'Electrical Inspection',
  'Mileage Service',
]

export const FLEET_PRIORITY_LEVELS = ['High', 'Medium', 'Low']

export const FLEET_PART_WARNINGS = {
  high: { label: 'Handle Immediately', tone: 'red' },
  medium: { label: 'Schedule ASAP', tone: 'yellow' },
  low: { label: 'Monitor', tone: 'blue' },
}
