import ConstructionRoundedIcon from '@mui/icons-material/ConstructionRounded'
import { Box, Button, Card, CardContent, Typography } from '@mui/material'
import { useLocation, useNavigate } from 'react-router-dom'

const TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/transactions': 'Transactions',
  '/merchants': 'Merchants',
  '/audit': 'Audit log',
  '/help': 'Help & Support',
  '/settings': 'Settings',
}

export function ComingSoonPage() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const title = TITLES[pathname] ?? 'This section'

  return (
    <Box>
      <Card>
        <CardContent sx={{ py: { xs: 5, sm: 7 }, px: { xs: 2, sm: 4 }, textAlign: 'center' }}>
          <ConstructionRoundedIcon sx={{ fontSize: 52, color: 'text.secondary', mb: 2 }} aria-hidden />
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3, maxWidth: 440, mx: 'auto' }}>
            This section isn’t available yet. You can use <strong>Users</strong> and <strong>KYC queue</strong> today — the rest of the console will be added in a future release.
          </Typography>
          <Button variant="contained" onClick={() => navigate('/users')}>
            Go to Users
          </Button>
        </CardContent>
      </Card>
    </Box>
  )
}
