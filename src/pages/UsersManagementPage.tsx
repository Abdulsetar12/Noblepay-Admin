import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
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
  LinearProgress,
} from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiRequestError } from '../api/errors'
import type { ListedEndUser } from '../api/admin'
import { patchGetAllUsers } from '../api/admin'
import { resolveMediaUrl } from '../config/env'
import { PageHeader } from '../components/PageHeader'
import { formatDateTime, kycStatusChipColor } from '../utils/format'

type KycFilterOption = '' | 'Pending' | 'Submitted' | 'Approved' | 'Rejected'

export function UsersManagementPage() {
  const navigate = useNavigate()

  const [rows, setRows] = useState<ListedEndUser[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [draftFullName, setDraftFullName] = useState('')
  const [draftEmail, setDraftEmail] = useState('')
  const [draftPhone, setDraftPhone] = useState('')
  const [draftKyc, setDraftKyc] = useState<KycFilterOption>('')

  const [appliedFullName, setAppliedFullName] = useState('')
  const [appliedEmail, setAppliedEmail] = useState('')
  const [appliedPhone, setAppliedPhone] = useState('')
  const [appliedKyc, setAppliedKyc] = useState<KycFilterOption>('')

  const [pageZero, setPageZero] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(20)

  const buildBody = useCallback(() => {
    const body: {
      page: number
      limit: number
      full_name?: string
      email?: string
      phone_number?: string
      kyc_status?: string
    } = {
      page: pageZero + 1,
      limit: rowsPerPage,
    }
    if (appliedFullName.trim()) body.full_name = appliedFullName.trim()
    if (appliedEmail.trim()) body.email = appliedEmail.trim()
    if (appliedPhone.trim()) body.phone_number = appliedPhone.trim()
    if (appliedKyc) body.kyc_status = appliedKyc
    return body
  }, [
    appliedEmail,
    appliedFullName,
    appliedKyc,
    appliedPhone,
    pageZero,
    rowsPerPage,
  ])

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
              : 'Unable to load users.'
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
    setAppliedKyc(draftKyc)
    setPageZero(0)
  }

  const resetFilters = () => {
    setDraftFullName('')
    setDraftEmail('')
    setDraftPhone('')
    setDraftKyc('')
    setAppliedFullName('')
    setAppliedEmail('')
    setAppliedPhone('')
    setAppliedKyc('')
    setPageZero(0)
  }

  function initials(fullName: string) {
    return fullName
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
  }

  return (
    <Box>
      <PageHeader
        title="Users"
        subtitle={
          'Search and list app users. Omitting status uses the backend default queue filter documented for this API (typically Submitted).'
        }
        actions={
          <Button variant="text" sx={{ width: { xs: '100%', sm: 'auto' } }} onClick={resetFilters}>
            Clear filters
          </Button>
        }
      />

      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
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
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel id="users-kyc-filter">KYC status</InputLabel>
              <Select
                labelId="users-kyc-filter"
                label="KYC status"
                value={draftKyc}
                onChange={(e) => setDraftKyc(e.target.value as KycFilterOption)}
                disabled={loading}
              >
                <MenuItem value="">
                  <em>Default (omit)</em>
                </MenuItem>
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="Submitted">Submitted</MenuItem>
                <MenuItem value="Approved">Approved</MenuItem>
                <MenuItem value="Rejected">Rejected</MenuItem>
              </Select>
            </FormControl>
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

          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table size="medium" sx={{ minWidth: 880 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Customer</TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Phone</TableCell>
                  <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Email</TableCell>
                  <TableCell>KYC</TableCell>
                  <TableCell sx={{ display: { xs: 'none', lg: 'table-cell' } }}>Submitted</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => {
                  const avatarUrl = resolveMediaUrl(row.profile_image_url)
                  const phoneDisp = `${row.country_code ?? ''}${row.phone_number ?? ''}`.trim() || '—'
                  return (
                    <TableRow key={row.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                      <TableCell sx={{ maxWidth: 260 }}>
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                          <Avatar
                            src={avatarUrl || undefined}
                            alt={row.full_name}
                            sx={{
                              width: 36,
                              height: 36,
                              bgcolor: 'secondary.light',
                              fontSize: '0.75rem',
                            }}
                          >
                            {initials(row.full_name)}
                          </Avatar>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {row.full_name}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ display: 'block' }}
                              title={String(row.id)}
                            >
                              User #{row.id}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ display: { xs: 'block', sm: 'none' }, mt: 0.25 }}
                            >
                              {phoneDisp}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, whiteSpace: 'nowrap' }}>
                        <Typography variant="body2">{phoneDisp}</Typography>
                      </TableCell>
                      <TableCell sx={{ display: { xs: 'none', md: 'table-cell' }, maxWidth: 220 }}>
                        <Typography variant="body2" noWrap title={row.email}>
                          {row.email}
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
                      <TableCell sx={{ display: { xs: 'none', lg: 'table-cell' } }}>
                        <Typography variant="body2" color="text.secondary">
                          {formatDateTime(row.kyc_submitted_at)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          aria-label="Open user detail page"
                          onClick={() => navigate(`/users/${row.id}`)}
                        >
                          <VisibilityRoundedIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  )
                })}
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Typography variant="body2" color="text.secondary">
                        No users matched your filters (or none were returned yet).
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
    </Box>
  )
}
