import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded'
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded'
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded'
import ManageHistoryRoundedIcon from '@mui/icons-material/ManageHistoryRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded'
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded'
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded'
import type { SvgIconComponent } from '@mui/icons-material'
import {
  AppBar,
  Avatar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

const DRAWER_WIDTH = 280

type NavItem = {
  label: string
  path: string
  icon: SvgIconComponent
  /** Shown in drawer; route still opens ComingSoonPage until implemented. */
  comingSoon?: boolean
}

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: DashboardRoundedIcon, comingSoon: true },
  { label: 'Users', path: '/users', icon: PeopleAltRoundedIcon },
  { label: 'KYC queue', path: '/kyc', icon: BadgeRoundedIcon },
  { label: 'Transactions', path: '/transactions', icon: ReceiptLongRoundedIcon, comingSoon: true },
  { label: 'Merchants', path: '/merchants', icon: StorefrontRoundedIcon, comingSoon: true },
  { label: 'Audit log', path: '/audit', icon: ManageHistoryRoundedIcon, comingSoon: true },
  { label: 'Help & Support', path: '/help', icon: HelpOutlineRoundedIcon, comingSoon: true },
  { label: 'Settings', path: '/settings', icon: SettingsRoundedIcon, comingSoon: true },
]

const HEADER_TITLE: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/users': 'Users',
  '/kyc': 'KYC queue',
  '/transactions': 'Transactions',
  '/merchants': 'Merchants',
  '/audit': 'Audit log',
  '/help': 'Help & Support',
  '/settings': 'Settings',
}

function headerTitle(pathname: string): string {
  if (pathname.startsWith('/users/')) return 'User detail'
  if (pathname.startsWith('/kyc/') && pathname !== '/kyc') return 'KYC review'
  return HEADER_TITLE[pathname] ?? 'Noble Pay Admin'
}

function isNavSelected(navPath: string, pathname: string): boolean {
  if (navPath === '/users') return pathname === '/users' || pathname.startsWith('/users/')
  if (navPath === '/kyc') return pathname === '/kyc' || pathname.startsWith('/kyc/')
  return pathname === navPath
}

export function MainLayout() {
  const theme = useTheme()
  const isMdUp = useMediaQuery(theme.breakpoints.up('md'))
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()

  const drawerContent = (
    <Stack sx={{ height: '100%', pt: { xs: 1, md: 2 } }}>
      <Stack direction="row" spacing={1.5} sx={{ px: 2.5, pb: 2, alignItems: 'center' }}>
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: 2,
            bgcolor: 'secondary.main',
            color: 'secondary.contrastText',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <PaymentsRoundedIcon />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700 }}>
            Noble Pay
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            Admin Console
          </Typography>
        </Box>
      </Stack>
      <Divider sx={{ mx: 2 }} />
      <List sx={{ px: 1, py: 2, flex: 1 }}>
        {navItems.map(({ label, path, icon: Icon, comingSoon }) => {
          const selected = isNavSelected(path, location.pathname)
          return (
            <ListItemButton
              key={path}
              selected={selected}
              onClick={() => {
                navigate(path)
                setMobileOpen(false)
              }}
              aria-current={selected ? 'page' : undefined}
            >
              <ListItemIcon sx={{ minWidth: 40, color: selected ? 'primary.main' : 'text.secondary' }}>
                <Icon fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary={label}
                secondary={comingSoon ? 'Coming soon' : undefined}
                slotProps={{
                  primary: { sx: { fontWeight: selected ? 600 : 500 } },
                  secondary: { sx: { typography: 'caption', color: 'warning.main', fontWeight: 600 } },
                }}
              />
            </ListItemButton>
          )
        })}
      </List>
      <Divider sx={{ mx: 2 }} />
      <Box sx={{ p: 2 }}>
        <ListItemButton
          onClick={() => {
            logout()
            navigate('/login', { replace: true })
            setMobileOpen(false)
          }}
          sx={{
            bgcolor: 'action.hover',
            '&:hover': { bgcolor: 'action.selected' },
          }}
        >
          <ListItemIcon sx={{ minWidth: 40, color: 'error.main' }}>
            <LogoutRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Logout" slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
        </ListItemButton>
      </Box>
    </Stack>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: 'background.paper',
          color: 'text.primary',
          borderBottom: '1px solid',
          borderColor: 'divider',
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 56, sm: 64 }, px: { xs: 3, sm: 4, md: 5, lg: 6 } }}>
          {!isMdUp ? (
            <IconButton
              color="inherit"
              edge="start"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              sx={{ mr: 1 }}
            >
              <MenuRoundedIcon />
            </IconButton>
          ) : null}
          <Typography variant="subtitle1" sx={{ flexGrow: 1, fontWeight: 600 }} component="div">
            {headerTitle(location.pathname)}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' }, maxWidth: 180 }} noWrap>
              {user?.email}
            </Typography>
            <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.dark', fontSize: '0.875rem' }}>
              {(user?.full_name ?? user?.email ?? 'A')
                .trim()
                .split(/\s+/)
                .map((part) => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase() || 'A'.toUpperCase()}
            </Avatar>
          </Stack>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: '100%',
          maxWidth: '100%',
          overflowX: 'hidden',
          /* Toolbar height + breathing room below app bar */
          pt: { xs: 'calc(56px + 24px)', sm: 'calc(64px + 40px)' },
          pb: { xs: 4, md: 5 },
          px: { xs: 3, sm: 4, md: 5, lg: 6 },
        }}
      >
        <Outlet />
      </Box>
    </Box>
  )
}
