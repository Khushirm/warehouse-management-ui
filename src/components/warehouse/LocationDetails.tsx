import AddBoxOutlined from '@mui/icons-material/AddBoxOutlined';
import OutboxOutlined from '@mui/icons-material/OutboxOutlined';
import { Box, Button, Card, CardContent, Chip, Typography } from '@mui/material';

import type { WarehouseLocation } from '../../api/types';
import { formatDateTime, formatNumber } from '../../lib/format';
import { STATE_LABEL, locationState } from './locationState';

interface LocationDetailsProps {
  location: WarehouseLocation | null;
  canOperate: boolean;
  shuttleBlocked: boolean;
  onLoadHere: (code: string) => void;
  onUnload: (location: WarehouseLocation) => void;
}

function DetailRow({ label, value, testId }: { label: string; value: string; testId?: string }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 1, py: 0.75, borderBottom: 1, borderColor: 'divider' }}>
      <Typography component="dt" variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography component="dd" variant="body2" sx={{ m: 0, wordBreak: 'break-word' }} data-testid={testId}>
        {value}
      </Typography>
    </Box>
  );
}

export default function LocationDetails({ location, canOperate, shuttleBlocked, onLoadHere, onUnload }: LocationDetailsProps) {
  if (!location) {
    return (
      <Card data-testid="location-details">
        <CardContent>
          <Typography variant="h2" gutterBottom>
            Location details
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Select a location on the map to see its pallet and available actions.
          </Typography>
        </CardContent>
      </Card>
    );
  }

  const state = locationState(location);
  const pallet = location.pallet;

  return (
    <Card data-testid="location-details" aria-live="polite">
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}>
          <Typography variant="h2" data-testid="details-location">
            {location.code}
          </Typography>
          <Chip
            size="small"
            label={STATE_LABEL[state]}
            color={state === 'free' ? 'success' : state === 'occupied' ? 'error' : 'default'}
            data-testid="details-state"
          />
        </Box>

        {state === 'transfer' && (
          <Typography variant="body2" color="text.secondary">
            A1 is the transfer point. Pallets are palletised here before the shuttle stores them, and unloaded
            pallets return here as they leave the warehouse. It never holds stock.
          </Typography>
        )}

        {state === 'free' && (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              This storage location is free.
            </Typography>
            {canOperate && (
              <Button
                variant="contained"
                startIcon={<AddBoxOutlined />}
                onClick={() => onLoadHere(location.code)}
                disabled={shuttleBlocked}
              >
                Load pallet here
              </Button>
            )}
          </>
        )}

        {state === 'occupied' && pallet && (
          <>
            <Box component="dl" sx={{ m: 0, mb: 2 }} data-testid="pallet-details">
              <DetailRow label="Pallet number" value={pallet.pallet_number} testId="detail-pallet-number" />
              <DetailRow label="Barcode" value={pallet.barcode} testId="detail-barcode" />
              <DetailRow label="Product" value={pallet.product_name} testId="detail-product" />
              <DetailRow label="Quantity" value={formatNumber(pallet.quantity)} testId="detail-quantity" />
              <DetailRow label="Loaded" value={formatDateTime(pallet.loaded_at)} />
              <DetailRow label="Loaded by" value={pallet.loaded_by ?? '—'} />
            </Box>
            {canOperate && (
              <Button
                variant="contained"
                color="error"
                startIcon={<OutboxOutlined />}
                onClick={() => onUnload(location)}
                disabled={shuttleBlocked}
              >
                Unload to A1
              </Button>
            )}
          </>
        )}

        {canOperate && shuttleBlocked && state !== 'transfer' && (
          <Typography variant="caption" color="warning.dark" display="block" sx={{ mt: 1 }}>
            The shuttle is not accepting transfers right now.
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
