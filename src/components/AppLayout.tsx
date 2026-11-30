import AdminPanelSettingsOutlined from '@mui/icons-material/AdminPanelSettingsOutlined';
import BatteryChargingFullOutlined from '@mui/icons-material/BatteryChargingFullOutlined';
import GridViewOutlined from '@mui/icons-material/GridViewOutlined';
import InsightsOutlined from '@mui/icons-material/InsightsOutlined';
import LogoutOutlined from '@mui/icons-material/LogoutOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import WarehouseOutlined from '@mui/icons-material/WarehouseOutlined';
import {
  AppBar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useState, type ReactElement } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';

import { useAuth } from '../auth/AuthContext';
import { ROLE_LABELS, can, type Permission } from '../auth/permissions';

const DRAWER_WIDTH = 232;

interface NavItem {
  to: string;
  label: string;
  icon: ReactElement;
  permission: Permission;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/warehouse', label: 'Warehouse map', icon: <GridViewOutlined />, permission: 'viewWarehouse' },
  { to: '/dashboard', label: 'Auditor dashboard', icon: <InsightsOutlined />, permission: 'viewDashboard' },
  { to: '/shuttle', label: 'Shuttle status', icon: <BatteryChargingFullOutlined />, permission: 'viewShuttle' },
  { to: '/users', label: 'User management', icon: <AdminPanelSettingsOutlined />, permission: 'manageUsers' },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [mobileOpen, setMobileOpen] = useState(false);

  const items = NAV_ITEMS.filter((item) => can(user?.role, item.permission));

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const navigation = (
    <Box component="nav" aria-label="Main navigation">
      <List>
        {items.map((item) => (
          <ListItemButton
            key={item.to}
            component={NavLink}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            sx={{
              mx: 1,
              borderRadius: 1,
              '&.active': { bgcolor: 'action.selected', fontWeight: 600 },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar sx={{ gap: 1 }}>
          {!isDesktop && (
            <IconButton color="inherit" edge="start" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
              <MenuIcon />
            </IconButton>
          )}
          <WarehouseOutlined aria-hidden />
          <Typography variant="h6" component="span" noWrap sx={{ flexGrow: 1, fontWeight: 600 }}>
            Warehouse
          </Typography>
          {user && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
              <Typography
                variant="body2"
                noWrap
                data-testid="current-user"
                sx={{ display: { xs: 'none', sm: 'block' }, maxWidth: 180 }}
              >
                {user.display_name}
              </Typography>
              <Chip
                size="small"
                label={ROLE_LABELS[user.role]}
                data-testid="current-role"
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: 'inherit' }}
              />
              <Tooltip title="Sign out">
                <IconButton color="inherit" aria-label="Sign out" onClick={handleLogout}>
                  <LogoutOutlined />
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </Toolbar>
      </AppBar>

      {isDesktop ? (
        <Drawer
          variant="permanent"
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
          }}
        >
          <Toolbar />
          {navigation}
        </Drawer>
      ) : (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}
        >
          {/* Spacer: the app bar stays above the drawer. */}
          <Toolbar />
          <Divider />
          {navigation}
        </Drawer>
      )}

      <Box
        component="main"
        id="main-content"
        sx={{ flexGrow: 1, minWidth: 0, px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 3 } }}
      >
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
