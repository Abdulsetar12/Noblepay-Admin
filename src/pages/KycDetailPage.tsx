import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  LinearProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { DetailField } from '../components/DetailField'
import { ApiRequestError } from '../api/errors'
import { getApproveKyc, getViewUser, patchRejectKyc } from '../api/admin'
import { resolveMediaUrl } from '../config/env'
import { formatDateTime, kycStatusChipColor } from '../utils/format'

export function KycDetailPage() {
  const { userId } = useParams<{ userId: string }>()
  const numericId = Number(userId)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<Awaited<ReturnType<typeof getViewUser>> | null>(null)

  const [dialog, setDialog] = useState<'approve' | 'reject' | null>(null)
  const [reason, setReason] = useState('')
  const [toast, setToast] = useState<{ severity: 'success' | 'error'; msg: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const invalidId = !Number.isFinite(numericId) || numericId < 1

  useEffect(() => {
    if (invalidId) {
      setLoading(false)
      return
    }

    let cancelled = false
    const ac = new AbortController()

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res = await getViewUser(numericId, ac.signal)
        if (!cancelled) setData(res)
      } catch (e: unknown) {
        if ((e as Error).name === 'AbortError') return
        const msg =
          e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : 'Unable to load submission.'
        if (!cancelled) {
          setError(msg)
          setData(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
      ac.abort()
    }
  }, [numericId, invalidId])

  const closeDialog = () => {
    if (busy) return
    setDialog(null)
    setReason('')
  }

  const refresh = async () => {
    if (invalidId) return
    setBusy(true)
    try {
      const next = await getViewUser(numericId)
      setData(next)
    } catch (e: unknown) {
      const msg = e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : 'Refresh failed.'
      setToast({ severity: 'error', msg })
    } finally {
      setBusy(false)
    }
  }

  const submit = async () => {
    if (!data || !dialog || data.user.kyc_status !== 'Submitted') return
    if (dialog === 'reject') {
      const trimmed = reason.trim()
      if (trimmed.length < 3 || trimmed.length > 500) {
        setToast({ severity: 'error', msg: 'Reason must be 3–500 characters.' })
        return
      }
    }

    setBusy(true)
    setToast(null)
    try {
      if (dialog === 'approve') await getApproveKyc(data.user.id)
      else await patchRejectKyc(data.user.id, reason.trim())
      closeDialog()
      await refresh()
      setToast({
        severity: 'success',
        msg: dialog === 'approve' ? 'KYC approved successfully.' : 'KYC rejected successfully.',
      })
    } catch (e: unknown) {
      const msg = e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : 'Action failed.'
      setToast({ severity: 'error', msg })
    } finally {
      setBusy(false)
    }
  }

  if (invalidId) {
    return (
      <Box>
        <Button component={RouterLink} to="/kyc" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>
          Back to KYC queue
        </Button>
        <Alert severity="warning">Invalid user id in URL.</Alert>
      </Box>
    )
  }

  if (loading && !data) {
    return (
      <Box>
        <Button component={RouterLink} to="/kyc" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>
          Back to KYC queue
        </Button>
        <LinearProgress />
      </Box>
    )
  }

  if (!data) {
    return (
      <Box>
        <Button component={RouterLink} to="/kyc" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>
          Back to queue
        </Button>
        <Alert severity={error ? 'error' : 'warning'}>{error ?? 'Submission not found.'}</Alert>
      </Box>
    )
  }

  const { user, kyc } = data
  const actionable = user.kyc_status === 'Submitted'

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
        <Button component={RouterLink} to="/kyc" startIcon={<ArrowBackRoundedIcon />} sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}>
          Back to queue
        </Button>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
          <Button variant="outlined" onClick={refresh} disabled={busy}>
            Refresh
          </Button>
          <Button variant="contained" color="success" disabled={!actionable || busy} onClick={() => setDialog('approve')}>
            Approve
          </Button>
          <Button variant="outlined" color="error" disabled={!actionable || busy} onClick={() => setDialog('reject')}>
            Reject
          </Button>
        </Stack>
      </Stack>

      {toast ? (
        <Alert severity={toast.severity} sx={{ mb: 2 }} onClose={() => setToast(null)}>
          {toast.msg}
        </Alert>
      ) : null}

      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
            {user.full_name}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            User #{user.id} • Submitted {formatDateTime(user.kyc_submitted_at)}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            <Chip label={`KYC ${user.kyc_status}`} variant="outlined" color={kycStatusChipColor(user.kyc_status)} />
            {kyc?.document_type ? (
              <Chip label={String(kyc.document_type).replace(/_/g, ' ')} variant="outlined" />
            ) : null}
          </Stack>
          {!actionable ? (
            <Alert severity="info" sx={{ mt: 2 }}>
              This user is no longer in <strong>Submitted</strong> status. Open the Users page for audit context.
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      <Grid container spacing={{ xs: 2, md: 2.5 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                Applicant
              </Typography>
              <Stack spacing={2}>
                <DetailField label="Full name" value={user.full_name} />
                <DetailField
                  label="Phone"
                  value={`${user.country_code ?? ''}${user.phone_number ?? ''}`.trim() || '—'}
                />
                <DetailField label="Email" value={user.email} />
                <DetailField label="Document number" value={kyc?.document_number ?? user.kyc_document_number ?? '—'} />
                <DetailField label="Submitted" value={formatDateTime(user.kyc_submitted_at)} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                Address snapshot
              </Typography>
              <Stack spacing={2}>
                <DetailField label="Date of birth" value={kyc?.date_of_birth ?? '—'} />
                <DetailField label="Street" value={kyc?.address ?? '—'} />
                <DetailField label="City" value={kyc?.city ?? '—'} />
                <DetailField label="State" value={kyc?.state ?? '—'} />
                <DetailField label="Postal code" value={kyc?.zip_code ?? '—'} />
                <DetailField label="Country" value={kyc?.country ?? '—'} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                Document previews
              </Typography>
              {!kyc ? (
                <Typography variant="body2" color="text.secondary">
                  No structured KYC document returned for this profile.
                </Typography>
              ) : (
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                  {[
                    { label: 'National ID • front', url: kyc.document_front_image_url },
                    { label: 'National ID • back', url: kyc.document_back_image_url },
                    { label: 'Selfie / liveness', url: kyc.document_selfie_image_url },
                  ].map(({ label, url }) => (
                    <Box key={label} sx={{ flex: '1 1 220px', minHeight: 200 }}>
                      <Typography variant="caption" color="text.secondary" sx={{ mb: 0.75, display: 'block' }}>
                        {label}
                      </Typography>
                      {resolveMediaUrl(url) ? (
                        <Box
                          component="img"
                          src={resolveMediaUrl(url)}
                          alt={label}
                          sx={{
                            width: '100%',
                            maxHeight: 340,
                            objectFit: 'contain',
                            borderRadius: 2,
                            border: '1px dashed',
                            borderColor: 'divider',
                            bgcolor: 'action.hover',
                          }}
                        />
                      ) : (
                        <Box
                          sx={{
                            borderRadius: 2,
                            border: '2px dashed',
                            borderColor: 'divider',
                            bgcolor: 'action.hover',
                            minHeight: 160,
                            display: 'grid',
                            placeItems: 'center',
                            px: 2,
                          }}
                        >
                          <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
                            No capture available
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog open={dialog != null} onClose={closeDialog} fullWidth maxWidth="sm">
        <DialogTitle>{dialog === 'approve' ? 'Approve KYC' : 'Reject KYC'}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Applicant <strong>{user.full_name}</strong> (User #{user.id})
          </Typography>
          {dialog === 'reject' ? (
            <TextField
              label="Rejection reason"
              fullWidth
              multiline
              minRows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              helperText={`${reason.trim().length} / 500`}
              disabled={busy}
            />
          ) : (
            <Typography variant="body2" color="text.secondary">
              Approve fires GET `/admin/approveKyc/:id`.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDialog} disabled={busy}>
            Cancel
          </Button>
          <Button variant="contained" color={dialog === 'approve' ? 'success' : 'error'} onClick={submit} disabled={busy}>
            Submit
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
