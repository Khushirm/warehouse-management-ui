import { createTheme } from '@mui/material/styles';

/** Location state colours. White text on each passes WCAG AA (>= 4.5:1). */
export const LOCATION_COLORS = {
  free: { main: '#2e7d32', hover: '#1b5e20', contrastText: '#ffffff' },
  occupied: { main: '#c62828', hover: '#8e0000', contrastText: '#ffffff' },
  transfer: { main: '#37474f', hover: '#263238', contrastText: '#ffffff' },
} as const;

export const theme = createTheme({
  palette: {
    primary: { main: '#1e3a5f' },
    secondary: { main: '#00796b' },
    background: { default: '#f4f6f8' },
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily:
      'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif',
    h1: { fontSize: '1.6rem', fontWeight: 600 },
    h2: { fontSize: '1.25rem', fontWeight: 600 },
    h3: { fontSize: '1.05rem', fontWeight: 600 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { textTransform: 'none' } } },
    MuiCard: { defaultProps: { variant: 'outlined' } },
    MuiPaper: { defaultProps: { elevation: 0 } },
  },
});
