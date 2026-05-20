/** Format ISO dates from the API for display in the UI. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d)
}

export function kycStatusChipColor(
  status: string,
): 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info' | 'secondary' {
  switch (status) {
    case 'Approved':
      return 'success'
    case 'Rejected':
      return 'error'
    case 'Submitted':
      return 'warning'
    default:
      return 'default'
  }
}
