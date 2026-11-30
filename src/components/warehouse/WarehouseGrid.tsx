import CheckCircleOutline from '@mui/icons-material/CheckCircleOutline';
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';
import SwapVertOutlined from '@mui/icons-material/SwapVertOutlined';
import { Box, ButtonBase, Typography } from '@mui/material';
import { memo } from 'react';

import type { WarehouseLocation } from '../../api/types';
import { LOCATION_COLORS } from '../../theme';
import { STATE_LABEL, describeLocation, locationState, type LocationState } from './locationState';

const COLUMNS = ['A', 'B', 'C', 'D', 'E'];
const ROWS = [1, 2, 3, 4, 5];

const STATE_ICON: Record<LocationState, typeof CheckCircleOutline> = {
  free: CheckCircleOutline,
  occupied: Inventory2Outlined,
  transfer: SwapVertOutlined,
};

interface CellProps {
  location: WarehouseLocation;
  selected: boolean;
  onSelect: (code: string) => void;
}

const LocationCell = memo(function LocationCell({ location, selected, onSelect }: CellProps) {
  const state = locationState(location);
  const colors = LOCATION_COLORS[state];
  const Icon = STATE_ICON[state];

  return (
    <ButtonBase
      focusRipple
      onClick={() => onSelect(location.code)}
      aria-pressed={selected}
      aria-label={describeLocation(location)}
      data-testid={`location-${location.code}`}
      data-state={state}
      sx={{
        aspectRatio: { xs: '1 / 1', md: 'auto' },
        minHeight: { md: 96 },
        width: '100%',
        borderRadius: 1.5,
        bgcolor: colors.main,
        color: colors.contrastText,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: { xs: 0, sm: 0.25 },
        px: 0.5,
        textAlign: 'center',
        overflow: 'hidden',
        // Transfer point: diagonal stripes so it is distinct without colour.
        backgroundImage:
          state === 'transfer'
            ? 'repeating-linear-gradient(135deg, rgba(255,255,255,0.10) 0 6px, transparent 6px 12px)'
            : undefined,
        outline: selected ? '3px solid' : 'none',
        outlineColor: 'primary.main',
        outlineOffset: 2,
        boxShadow: selected ? 3 : 0,
        transition: 'background-color 150ms, box-shadow 150ms',
        '&:hover': { bgcolor: colors.hover },
        '&.Mui-focusVisible': { outline: '3px solid', outlineColor: 'warning.main', outlineOffset: 2 },
      }}
    >
      <Typography component="span" sx={{ fontWeight: 700, fontSize: { xs: '0.9rem', sm: '1.05rem' }, lineHeight: 1.1 }}>
        {location.code}
      </Typography>
      <Box
        sx={{
          display: 'flex',
          // Phones: icon above the label so "Occupied" fits a ~60px cell.
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: 'center',
          gap: { xs: 0, sm: 0.4 },
          maxWidth: '100%',
        }}
      >
        <Icon sx={{ fontSize: { xs: 14, sm: 16 } }} aria-hidden />
        <Typography component="span" sx={{ fontSize: { xs: '0.62rem', sm: '0.75rem' }, fontWeight: 500, lineHeight: 1.1 }}>
          {state === 'transfer' ? 'Transfer' : STATE_LABEL[state]}
        </Typography>
      </Box>
      {location.pallet && (
        <Typography
          component="span"
          noWrap
          sx={{ display: { xs: 'none', sm: 'block' }, fontSize: '0.7rem', opacity: 0.9, maxWidth: '100%' }}
        >
          {location.pallet.pallet_number}
        </Typography>
      )}
    </ButtonBase>
  );
});

interface WarehouseGridProps {
  locations: WarehouseLocation[];
  selectedCode: string | null;
  onSelect: (code: string) => void;
}

/** 5x5 floor grid: columns A-E left to right, rows 1-5 top to bottom. */
export default function WarehouseGrid({ locations, selectedCode, onSelect }: WarehouseGridProps) {
  const byCode = new Map(locations.map((location) => [location.code, location]));

  return (
    <Box
      role="group"
      aria-label="Warehouse floor grid"
      data-testid="warehouse-grid"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto repeat(5, minmax(0, 1fr))',
        gap: { xs: 0.75, sm: 1.25 },
        alignItems: 'center',
      }}
    >
      <span aria-hidden />
      {COLUMNS.map((column) => (
        <Typography key={column} aria-hidden align="center" variant="caption" fontWeight={600} color="text.secondary">
          {column}
        </Typography>
      ))}
      {ROWS.map((row) => (
        <Box key={row} sx={{ display: 'contents' }}>
          <Typography aria-hidden variant="caption" fontWeight={600} color="text.secondary" sx={{ pr: 0.5 }}>
            {row}
          </Typography>
          {COLUMNS.map((column) => {
            const location = byCode.get(`${column}${row}`);
            return location ? (
              <LocationCell
                key={location.code}
                location={location}
                selected={selectedCode === location.code}
                onSelect={onSelect}
              />
            ) : (
              <Box key={`${column}${row}`} />
            );
          })}
        </Box>
      ))}
    </Box>
  );
}
