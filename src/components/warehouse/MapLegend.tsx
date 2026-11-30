import CheckCircleOutline from '@mui/icons-material/CheckCircleOutline';
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';
import SwapVertOutlined from '@mui/icons-material/SwapVertOutlined';
import { Box, Typography } from '@mui/material';

import { LOCATION_COLORS } from '../../theme';

const ITEMS = [
  { key: 'free', label: 'Free storage location', icon: CheckCircleOutline, color: LOCATION_COLORS.free.main },
  { key: 'occupied', label: 'Occupied (holds one pallet)', icon: Inventory2Outlined, color: LOCATION_COLORS.occupied.main },
  { key: 'transfer', label: 'A1 transfer point (pallets enter/leave)', icon: SwapVertOutlined, color: LOCATION_COLORS.transfer.main },
] as const;

export default function MapLegend() {
  return (
    <Box
      component="ul"
      aria-label="Map legend"
      data-testid="map-legend"
      sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexWrap: 'wrap', gap: { xs: 1, sm: 2.5 } }}
    >
      {ITEMS.map(({ key, label, icon: Icon, color }) => (
        <Box component="li" key={key} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Box
            aria-hidden
            sx={{
              width: 22,
              height: 22,
              borderRadius: 0.75,
              bgcolor: color,
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Icon sx={{ fontSize: 15 }} />
          </Box>
          <Typography variant="body2">{label}</Typography>
        </Box>
      ))}
    </Box>
  );
}
