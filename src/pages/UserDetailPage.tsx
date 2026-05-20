import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import {
  Alert,
  Avatar,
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

export function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>()
  const numericId = Number(userId)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<Awaited<ReturnType<typeof getViewUser>> | null>(null)

  const [toast, setToast] = useState<{ severity: 'success' | 'error'; msg: string } | null>(null)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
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
          e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : 'Unable to load user.'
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

  const refresh = async () => {
    if (invalidId) return
    setBusy(true)
    try {
      const res = await getViewUser(numericId)
      setData(res)
    } catch (e: unknown) {
      const msg =
        e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : 'Unable to refresh user.'
      setToast({ severity: 'error', msg })
    } finally {
      setBusy(false)
    }
  }

  const initials = data?.user.full_name
    ? data.user.full_name
        .trim()
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'NP'

  const handleApprove = async () => {
    if (!data || data.user.kyc_status !== 'Submitted') return
    setBusy(true)
    setToast(null)
    try {
      await getApproveKyc(data.user.id)
      await refresh()
      setToast({ severity: 'success', msg: 'KYC approved successfully.' })
    } catch (e: unknown) {
      const msg =
        e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : 'Approve failed.'
      setToast({ severity: 'error', msg })
    } finally {
      setBusy(false)
    }
  }

  const confirmReject = async () => {
    if (!data || data.user.kyc_status !== 'Submitted') return
    const reason = rejectReason.trim()
    if (reason.length < 3 || reason.length > 500) {
      setToast({ severity: 'error', msg: 'Rejection reason must be between 3 and 500 characters.' })
      return
    }
    setBusy(true)
    setToast(null)
    try {
      await patchRejectKyc(data.user.id, reason)
      setRejectOpen(false)
      setRejectReason('')
      await refresh()
      setToast({ severity: 'success', msg: 'KYC rejected successfully.' })
    } catch (e: unknown) {
      const msg =
        e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : 'Reject failed.'
      setToast({ severity: 'error', msg })
    } finally {
      setBusy(false)
    }
  }

  if (invalidId) {
    return (
      <Box>
        <Button component={RouterLink} to="/users" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>
          Back to Users
        </Button>
        <Alert severity="warning">Invalid user id in URL.</Alert>
      </Box>
    )
  }

  if (loading && !data) {
    return (
      <Box>
        <Button component={RouterLink} to="/users" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>
          Back to Users
        </Button>
        <LinearProgress />
      </Box>
    )
  }

  if (!data) {
    return (
      <Box>
        <Button component={RouterLink} to="/users" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>
          Back to Users
        </Button>
        <Alert severity={error ? 'error' : 'warning'}>{error ?? 'User not found.'}</Alert>
      </Box>
    )
  }

  const { user, kyc } = data
  const profileUrl = resolveMediaUrl(user.profile_image_url)
  const submitted = user.kyc_status === 'Submitted'

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
        <Button component={RouterLink} to="/users" startIcon={<ArrowBackRoundedIcon />} sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}>
          Back to Users
        </Button>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
          <Button variant="contained" color="success" disabled={!submitted || busy} onClick={handleApprove}>
            Approve KYC
          </Button>
          <Button variant="outlined" color="error" disabled={!submitted || busy} onClick={() => setRejectOpen(true)}>
            Reject KYC
          </Button>
          <Button variant="text" onClick={refresh} disabled={busy}>
            Refresh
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
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
            <Avatar sx={{ width: 56, height: 56, bgcolor: 'secondary.light', fontSize: '1.1rem' }} src={profileUrl || undefined}>
              {initials}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {user.full_name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                User #{user.id} • Joined {formatDateTime(user.created_at)}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
                <Chip
                  size="small"
                  label={`KYC: ${user.kyc_status}`}
                  color={kycStatusChipColor(user.kyc_status)}
                  variant="outlined"
                />
                <Chip size="small" variant="outlined" label={`Phone: ${user.country_code ?? ''}${user.phone_number ?? '—'}`} />
              </Stack>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Grid container spacing={{ xs: 2, md: 2.5 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                Contact & profile
              </Typography>
              <Stack spacing={2}>
                <DetailField label="Email" value={user.email ?? '—'} />
                <DetailField
                  label="Phone"
                  value={`${user.country_code ?? ''}${user.phone_number ?? ''}`.trim() || '—'}
                />
                <DetailField label="Submitted at" value={formatDateTime(user.kyc_submitted_at)} />
                <DetailField label="Updated" value={formatDateTime(user.updated_at)} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                Identity snapshot
              </Typography>
              <Stack spacing={2}>
                <DetailField label="Document number (user)" value={user.kyc_document_number ?? kyc?.document_number ?? '—'} />
                <DetailField label="DOB (KYC)" value={kyc?.date_of_birth ?? '—'} />
                <DetailField label="Address" value={kyc?.address ?? '—'} />
                <DetailField
                  label="City / state / postal"
                  value={[kyc?.city, kyc?.state, kyc?.zip_code].filter(Boolean).join(', ') || '—'}
                />
                <DetailField label="Country" value={kyc?.country ?? '—'} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                KYC captures
              </Typography>
              {!kyc ? (
                <Typography variant="body2" color="text.secondary">
                  No KYC document on file for this user yet.
                </Typography>
              ) : (
                <Stack spacing={2}>
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                    {[
                      { label: 'Document front', url: kyc.document_front_image_url },
                      { label: 'Document back', url: kyc.document_back_image_url },
                      { label: 'Selfie', url: kyc.document_selfie_image_url },
                    ].map(({ label, url }) => (
                      <Box key={label} sx={{ flex: '1 1 200px' }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>
                          {label}
                        </Typography>
                        {resolveMediaUrl(url) ? (
                          <Box
                            component="img"
                            src={resolveMediaUrl(url)}
                            alt={label}
                            sx={{ width: '100%', maxHeight: 320, objectFit: 'contain', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
                          />
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            Not provided
                          </Typography>
                        )}
                      </Box>
                    ))}
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    Document type: {kyc.document_type ?? '—'} • Stored KYC #{kyc.id}
                  </Typography>
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog open={rejectOpen} onClose={() => !busy && setRejectOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Reject KYC</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            User <strong>{user.full_name}</strong> (#{user.id}). Reason is required (3–500 characters).
          </Typography>
          <TextField
            label="Reject reason"
            fullWidth
            multiline
            minRows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            helperText={`${rejectReason.trim().length} / 500`}
            disabled={busy}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setRejectOpen(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="contained" color="error" onClick={confirmReject} disabled={busy}>
            Reject submission
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
