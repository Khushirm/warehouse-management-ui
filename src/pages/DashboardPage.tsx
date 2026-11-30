import { Alert, Box, Card, CardContent, Chip, Grid, List, ListItem, ListItemText, Skeleton, Typography } from '@mui/material';
import { useMemo } from 'react';

import { errorMessage } from '../api/client';
import { useDashboard, useMovements, useWarehouse } from '../api/hooks';
import type { Pallet } from '../api/types';
import LiveIndicator from '../components/LiveIndicator';
import PageHeader from '../components/PageHeader';
import OccupancyChart from '../components/dashboard/OccupancyChart';
import StatCard from '../components/dashboard/StatCard';
import StockTable from '../components/dashboard/StockTable';
import { formatDateTime, formatNumber } from '../lib/format';
import { LOCATION_COLORS } from '../theme';

export default function DashboardPage() {
  const dashboard = useDashboard();
  const warehouse = useWarehouse();
  const movements = useMovements(15);

  const pallets = useMemo(
    () => (warehouse.data?.locations ?? []).map((l) => l.pallet).filter((p): p is Pallet => p !== null),
    [warehouse.data],
  );

  if (dashboard.isError && !dashboard.data) {
    return <Alert severity="error">{errorMessage(dashboard.error)}</Alert>;
  }

  const summary = dashboard.data?.summary;

  return (
    <>
      <PageHeader
        title="Auditor dashboard"
        subtitle={
          dashboard.data ? (
            <LiveIndicator updatedAt={dashboard.dataUpdatedAt} isError={dashboard.isError} />
          ) : undefined
        }
      />

      {!summary ? (
        <Skeleton variant="rounded" height={480} aria-label="Loading dashboard" />
      ) : (
        <Grid container spacing={2}>
          <Grid size={{ xs: 6, md: 3 }}>
            <StatCard
              label="Occupied locations"
              value={`${summary.occupied}`}
              hint={`of ${summary.storage_capacity} storage locations`}
              testId="stat-occupied"
              accent={LOCATION_COLORS.occupied.main}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <StatCard
              label="Free locations"
              value={`${summary.free}`}
              hint="available for loading"
              testId="stat-free"
              accent={LOCATION_COLORS.free.main}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <StatCard label="Utilisation" value={`${summary.utilization_percent}%`} testId="stat-utilization" />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <StatCard
              label="Units in stock"
              value={formatNumber(summary.units_in_stock)}
              hint={`${summary.distinct_products} distinct products`}
              testId="stat-units"
            />
          </Grid>

          <Grid size={{ xs: 12, lg: 8 }}>
            <Card>
              <CardContent>
                <Typography variant="h2" gutterBottom>
                  Occupancy, last 7 days
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }} data-testid="history-definition">
                  {dashboard.data?.history_definition}
                </Typography>
                <OccupancyChart history={dashboard.data?.history ?? []} capacity={summary.storage_capacity} />
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 4 }}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="h2" gutterBottom>
                  Recent movements
                </Typography>
                {movements.isError && <Alert severity="warning">{errorMessage(movements.error)}</Alert>}
                <List dense disablePadding data-testid="movement-list" sx={{ maxHeight: 400, overflowY: 'auto' }}>
                  {(movements.data ?? []).map((movement) => (
                    <ListItem key={movement.id} disableGutters divider>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                            <Chip
                              size="small"
                              label={movement.kind === 'load' ? 'Load' : 'Unload'}
                              color={movement.kind === 'load' ? 'primary' : 'default'}
                              variant={movement.kind === 'load' ? 'filled' : 'outlined'}
                            />
                            <span>
                              {movement.pallet_number} {movement.kind === 'load' ? '→' : '←'} {movement.location}
                            </span>
                          </Box>
                        }
                        secondary={`${formatDateTime(movement.occurred_at)} · ${movement.performed_by_username || 'system'}`}
                      />
                    </ListItem>
                  ))}
                  {movements.data?.length === 0 && (
                    <Typography variant="body2" color="text.secondary">
                      No movements yet.
                    </Typography>
                  )}
                </List>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={12}>
            <Card>
              <CardContent>
                <Typography variant="h2" gutterBottom>
                  Pallets in stock ({pallets.length})
                </Typography>
                <StockTable pallets={pallets} />
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </>
  );
}
