import Battery20 from '@mui/icons-material/Battery20';
import Battery50 from '@mui/icons-material/Battery50';
import BatteryFull from '@mui/icons-material/BatteryFull';
import { Alert, Box, Card, CardContent, Chip, LinearProgress, Skeleton, Typography, type ChipProps } from '@mui/material';

import { errorMessage } from '../api/client';
import { useShuttle } from '../api/hooks';
import type { ShuttleStatus } from '../api/types';
import LiveIndicator from '../components/LiveIndicator';
import PageHeader from '../components/PageHeader';
import { formatDateTime } from '../lib/format';

const STATUS_COLOR: Record<ShuttleStatus, ChipProps['color']> = {
  idle: 'success',
  busy: 'info',
  charging: 'warning',
  maintenance: 'warning',
  offline: 'error',
};

function batteryColor(percent: number): 'error' | 'warning' | 'success' {
  if (percent < 20) return 'error';
  if (percent < 50) return 'warning';
  return 'success';
}

export default function ShuttlePage() {
  const shuttle = useShuttle();

  return (
    <>
      <PageHeader
        title="Shuttle status"
        subtitle={
          shuttle.data ? <LiveIndicator updatedAt={shuttle.dataUpdatedAt} isError={shuttle.isError} /> : undefined
        }
      />
      {shuttle.isError && !shuttle.data && <Alert severity="error">{errorMessage(shuttle.error)}</Alert>}
      {shuttle.isPending && <Skeleton variant="rounded" height={260} sx={{ maxWidth: 560 }} />}
      {shuttle.data && (
        <Card sx={{ maxWidth: 560 }} data-testid="shuttle-card">
          <CardContent>
            <Typography variant="body2" color="text.secondary">
              Shuttle identifier
            </Typography>
            <Typography variant="h2" component="p" data-testid="shuttle-identifier" sx={{ mb: 2 }}>
              {shuttle.data.identifier}
            </Typography>

            <Typography variant="body2" color="text.secondary" gutterBottom>
              Status
            </Typography>
            <Chip
              label={shuttle.data.status_label}
              color={STATUS_COLOR[shuttle.data.status]}
              data-testid="shuttle-status"
              sx={{ mb: 1 }}
            />
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {shuttle.data.accepts_transfers
                ? 'Accepting load and unload transfers.'
                : 'Not accepting transfers; loading and unloading are blocked.'}
            </Typography>

            <Typography variant="body2" color="text.secondary" gutterBottom>
              Battery
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
              {shuttle.data.battery_percent < 20 ? (
                <Battery20 color="error" aria-hidden />
              ) : shuttle.data.battery_percent < 50 ? (
                <Battery50 color="warning" aria-hidden />
              ) : (
                <BatteryFull color="success" aria-hidden />
              )}
              <LinearProgress
                variant="determinate"
                value={shuttle.data.battery_percent}
                color={batteryColor(shuttle.data.battery_percent)}
                aria-label="Battery level"
                sx={{ flexGrow: 1, height: 10, borderRadius: 5 }}
              />
              <Typography variant="h3" component="p" data-testid="shuttle-battery" sx={{ minWidth: 48, textAlign: 'right' }}>
                {shuttle.data.battery_percent}%
              </Typography>
            </Box>

            <Typography variant="body2" color="text.secondary">
              Last transfer: {formatDateTime(shuttle.data.last_activity_at)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Record updated: {formatDateTime(shuttle.data.updated_at)}
            </Typography>
          </CardContent>
        </Card>
      )}
    </>
  );
}
