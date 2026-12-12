export const RAIL_STAGES = [
  { id: 'home', label: 'Search', hint: 'Routes & Date', path: '/apps/rail-travel' },
  { id: 'search', label: 'Select Train', hint: 'Seat & Price', path: '/apps/rail-travel/search' },
  { id: 'passengers', label: 'Select Passengers', hint: 'Passengers & Seat', path: '/apps/rail-travel/passengers' },
  { id: 'checkout', label: 'Confirm Order', hint: 'Review & Pay', path: '/apps/rail-travel/checkout' },
  { id: 'orders', label: 'Orders', hint: 'Travel Records', path: '/apps/rail-travel/orders' },
  { id: 'service', label: 'Service', hint: 'Reminders & Waitlist', path: '/apps/rail-travel/service' },
]

export const RAIL_STAGE_PATHS = Object.fromEntries(RAIL_STAGES.map(item => [item.id, item.path]))

export function railPathByPane (pane = 'home') {
  return RAIL_STAGE_PATHS[pane] || RAIL_STAGE_PATHS.home
}
