export function todayText () {
  return new Date().toISOString().slice(0, 10)
}

export function addMonths (dateText, months = 1) {
  const date = new Date(`${String(dateText || '').slice(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) {
    return todayText()
  }
  date.setMonth(date.getMonth() + Number(months || 0))
  return date.toISOString().slice(0, 10)
}

export function formatMoney (value = 0) {
  return `¥${Number(value || 0).toFixed(2)}`
}

export function statusClass (status = '') {
  if (status === 'Rented' || status === 'Received' || status === 'Completed') {
    return 'ok'
  }
  if (status === 'Overdue' || status === 'Pending Repair' || status === 'Pending') {
    return 'warn'
  }
  if (status === 'In Progress') {
    return 'mid'
  }
  return 'idle'
}
