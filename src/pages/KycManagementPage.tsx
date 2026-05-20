import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
  linearProgressClasses,
} from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ListedEndUser } from '../api/admin'
import { getApproveKyc, patchGetAllUsers, patchRejectKyc } from '../api/admin'
import { ApiRequestError } from '../api/errors'
import { PageHeader } from '../components/PageHeader'
import { resolveMediaUrl } from '../config/env'
import { formatDateTime, kycStatusChipColor } from '../utils/format'

export function KycManagementPage() {
  const navigate = useNavigate()

  const [rows, setRows] = useState<ListedEndUser[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [draftFullName, setDraftFullName] = useState('')
  const [draftEmail, setDraftEmail] = useState('')
  const [draftPhone, setDraftPhone] = useState('')

  const [appliedFullName, setAppliedFullName] = useState('')
  const [appliedEmail, setAppliedEmail] = useState('')
  const [appliedPhone, setAppliedPhone] = useState('')

  const [pageZero, setPageZero] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(20)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogKind, setDialogKind] = useState<'approve' | 'reject' | null>(null)
  const [dialogRow, setDialogRow] = useState<ListedEndUser | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const buildBody = useCallback(() => {
    const body: {
      page: number
      limit: number
      kyc_status: string
      full_name?: string
      email?: string
      phone_number?: string
    } = {
      page: pageZero + 1,
      limit: rowsPerPage,
      kyc_status: 'Submitted',
    }
    if (appliedFullName.trim()) body.full_name = appliedFullName.trim()
    if (appliedEmail.trim()) body.email = appliedEmail.trim()
    if (appliedPhone.trim()) body.phone_number = appliedPhone.trim()
    return body
  }, [appliedEmail, appliedFullName, appliedPhone, pageZero, rowsPerPage])

  useEffect(() => {
    let cancelled = false
    const ac = new AbortController()

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await patchGetAllUsers(buildBody(), ac.signal)
        if (cancelled) return
        setRows(data.users)
        setTotalCount(data.pagination.total)
      } catch (e: unknown) {
        if ((e as Error).name === 'AbortError') return
        const msg =
          e instanceof ApiRequestError
            ? e.message
            : e instanceof Error
              ? e.message
              : 'Unable to load KYC queue.'
        if (!cancelled) setError(msg)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
      ac.abort()
    }
  }, [buildBody])

  const applyFilters = () => {
    setAppliedFullName(draftFullName)
    setAppliedEmail(draftEmail)
    setAppliedPhone(draftPhone)
    setPageZero(0)
  }

  const resetFilters = () => {
    setDraftFullName('')
    setDraftEmail('')
    setDraftPhone('')
    setAppliedFullName('')
    setAppliedEmail('')
    setAppliedPhone('')
    setPageZero(0)
  }

  const closeDialog = () => {
    if (busy) return
    setDialogOpen(false)
    setDialogKind(null)
    setDialogRow(null)
    setReason('')
  }

  const openDialog = (row: ListedEndUser, kind: 'approve' | 'reject') => {
    setDialogRow(row)
    setDialogKind(kind)
    setReason('')
    setDialogOpen(true)
  }

  const submitDialog = async () => {
    if (!dialogRow || !dialogKind) return
    if (dialogKind === 'reject') {
      const trimmed = reason.trim()
      if (trimmed.length < 3 || trimmed.length > 500) {
        setError('Reject reason must be between 3 and 500 characters.')
        return
      }
    }

    setBusy(true)
    setError(null)

    try {
      if (dialogKind === 'approve') await getApproveKyc(dialogRow.id)
      else await patchRejectKyc(dialogRow.id, reason.trim())
      closeDialog()
      const data = await patchGetAllUsers(buildBody())
      setRows(data.users)
      setTotalCount(data.pagination.total)
    } catch (e: unknown) {
      const msg =
        e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : 'Action failed.'
      setError(msg)
    } finally {
      setBusy(false)
    }
  }

  const initials = (fullName: string) =>
    fullName
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()

  return (
    <Box>
      <PageHeader
        title="KYC queue"
        subtitle="Uses PATCH /admin/getAllUsers with kyc_status Submitted—the same underlying users listing used elsewhere."
        actions={
          <Button variant="text" sx={{ width: { xs: '100%', sm: 'auto' } }} onClick={resetFilters}>
            Clear filters
          </Button>
        }
      />

      {error ? (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      ) : null}

      <Card sx={{ overflow: 'hidden' }}>
        {loading ? (
          <LinearProgress
            sx={{
              [`& .${linearProgressClasses.bar}`]: { transition: 'transform 160ms linear' },
            }}
          />
        ) : null}
        <Stack spacing={2} sx={{ p: { xs: 2.5, sm: 3 } }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            sx={{ alignItems: { md: 'flex-end' }, flexWrap: 'wrap' }}
          >
            <TextField
              label="Full name"
              size="small"
              sx={{ flex: { md: '1 1 180px' } }}
              value={draftFullName}
              onChange={(e) => setDraftFullName(e.target.value)}
              disabled={loading}
              onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            />
            <TextField
              label="Email"
              size="small"
              sx={{ flex: { md: '1 1 200px' } }}
              value={draftEmail}
              onChange={(e) => setDraftEmail(e.target.value)}
              disabled={loading}
              onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            />
            <TextField
              label="Phone"
              size="small"
              sx={{ flex: { md: '1 1 160px' } }}
              value={draftPhone}
              onChange={(e) => setDraftPhone(e.target.value)}
              disabled={loading}
              onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            />
            <Button
              variant="contained"
              startIcon={<SearchRoundedIcon />}
              sx={{ alignSelf: { xs: 'stretch', md: 'center' }, minWidth: 140 }}
              onClick={applyFilters}
              disabled={loading}
            >
              Apply
            </Button>
          </Stack>

          <Chip size="small" color="warning" variant="outlined" label='Queue filter: Submitted only' sx={{ alignSelf: 'flex-start' }} />

          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table size="medium" sx={{ minWidth: 860 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Applicant</TableCell>
                  <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Submitted</TableCell>
                  <TableCell>KYC</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => {
                  const avatarUrl = resolveMediaUrl(row.profile_image_url)
                  const phoneDisp = `${row.country_code ?? ''}${row.phone_number ?? ''}`.trim() || '—'
                  return (
                    <TableRow key={row.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                      <TableCell sx={{ maxWidth: 280 }}>
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                          <Avatar
                            src={avatarUrl || undefined}
                            alt={row.full_name}
                            sx={{ width: 36, height: 36, bgcolor: 'secondary.light', fontSize: '0.75rem' }}
                          >
                            {initials(row.full_name)}
                          </Avatar>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {row.full_name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                              User #{row.id} • {phoneDisp}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                              {row.email}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ display: { xs: 'none', md: 'table-cell' }, whiteSpace: 'nowrap' }}>
                        <Typography variant="body2" color="text.secondary">
                          {formatDateTime(row.kyc_submitted_at)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={row.kyc_status}
                          color={kycStatusChipColor(row.kyc_status)}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end', flexWrap: 'wrap', gap: 0.5 }}>
                          <IconButton size="small" aria-label="Open KYC review" onClick={() => navigate(`/kyc/${row.id}`)}>
                            <VisibilityRoundedIcon fontSize="small" />
                          </IconButton>
                          <Button size="small" variant="contained" color="success" onClick={() => openDialog(row, 'approve')}>
                            Approve
                          </Button>
                          <Button size="small" variant="outlined" color="error" onClick={() => openDialog(row, 'reject')}>
                            Reject
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  )
                })}
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <Typography variant="body2" color="text.secondary">
                        No submissions waiting for review right now.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            component="div"
            rowsPerPageOptions={[10, 20, 50, 100]}
            count={totalCount}
            rowsPerPage={rowsPerPage}
            page={pageZero}
            onPageChange={(_, p) => setPageZero(p)}
            onRowsPerPageChange={(e) => {
              const next = parseInt(e.target.value, 10)
              setRowsPerPage(Number.isFinite(next) ? next : 20)
              setPageZero(0)
            }}
          />
        </Stack>
      </Card>

      <Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth="sm">
        <DialogTitle>{dialogKind === 'approve' ? 'Approve KYC' : 'Reject KYC'}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Applicant <strong>{dialogRow?.full_name}</strong> (User #{dialogRow?.id})
          </Typography>
          {dialogKind === 'reject' ? (
            <TextField
              label="Reject reason"
              fullWidth
              multiline
              minRows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              helperText={`${reason.trim().length} / 500 • Min 3 characters`}
              disabled={busy}
            />
          ) : (
            <Typography variant="body2" color="text.secondary">
              Confirm approval for this applicant. This fires GET /admin/approveKyc/:id immediately.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDialog} disabled={busy}>
            Cancel
          </Button>
          <Button variant="contained" color={dialogKind === 'approve' ? 'success' : 'error'} onClick={submitDialog} disabled={busy}>
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
