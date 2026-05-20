import { createTheme } from '@mui/material/styles'

/** Noble Pay palette tokens — `EthioPay-master/app/.../theme/Color.kt` (NoblePayNavy, NoblePayGreen, canvas). */
export const noblePayTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#0D9F5F',
      dark: '#0a7f4c',
      light: '#3dcf8d',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#0E2847',
      dark: '#081624',
      light: '#2d4a6f',
      contrastText: '#ffffff',
    },
    background: {
      default: '#F7F9FC',
      paper: '#ffffff',
    },
    divider: 'rgba(14, 40, 71, 0.08)',
    text: {
      primary: '#111827',
      secondary: '#6B7280',
    },
    success: { main: '#059669' },
    warning: { main: '#B45309' },
    error: { main: '#B3261E' },
    info: { main: '#1A56BE' },
  },
  typography: {
    fontFamily: '"Plus Jakarta Sans", "Roboto", "Helvetica", "Arial", sans-serif',
    h4: { fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontWeight: 700, letterSpacing: '-0.02em' },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 600 },
    button: { fontWeight: 600, textTransform: 'none' },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          scrollbarColor: '#cbd5e1 transparent',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 10 },
        sizeLarge: { paddingInline: 22, paddingBlock: 12 },
      },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: { borderRadius: 16 },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: '1px solid',
          borderColor: 'divider',
          backgroundImage: 'none',
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: { borderRadius: 10, marginInline: 8, marginBlock: 2 },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          border: '1px solid',
          borderColor: 'divider',
          boxShadow: 'none',
        },
      },
    },
  },
})
