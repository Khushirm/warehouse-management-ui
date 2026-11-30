import AddBoxOutlined from '@mui/icons-material/AddBoxOutlined';
import { Alert, Box, Button, Card, CardContent, Chip, Grid, Skeleton, Stack } from '@mui/material';
import { useMemo, useState } from 'react';

import { errorMessage } from '../api/client';
import { useShuttle, useWarehouse } from '../api/hooks';
import type { Pallet } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { can } from '../auth/permissions';
import LiveIndicator from '../components/LiveIndicator';
import { useNotify } from '../components/Notifier';
import PageHeader from '../components/PageHeader';
import LoadPalletDialog from '../components/warehouse/LoadPalletDialog';
import LocationDetails from '../components/warehouse/LocationDetails';
import MapLegend from '../components/warehouse/MapLegend';
import UnloadDialog from '../components/warehouse/UnloadDialog';
import WarehouseGrid from '../components/warehouse/WarehouseGrid';

export default function WarehousePage() {
  const { user } = useAuth();
  const notify = useNotify();
  const warehouse = useWarehouse();
  const shuttle = useShuttle();
  const canOperate = can(user?.role, 'operateStock');

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [loadOpen, setLoadOpen] = useState(false);
  const [loadPreset, setLoadPreset] = useState<string | null>(null);
  const [unloadTarget, setUnloadTarget] = useState<{ code: string; pallet: Pallet } | null>(null);

  const locations = useMemo(() => warehouse.data?.locations ?? [], [warehouse.data]);
  const selected = locations.find((location) => location.code === selectedCode) ?? null;
  const freeLocations = useMemo(
    () => locations.filter((l) => l.kind === 'storage' && !l.pallet).map((l) => l.code),
    [locations],
  );
  const summary = warehouse.data?.summary;
  const shuttleBlocked = shuttle.data ? !shuttle.data.accepts_transfers : false;

  const openLoad = (preset: string | null) => {
    setLoadPreset(preset);
    setLoadOpen(true);
  };

  return (
    <>
      <PageHeader
        title="Warehouse map"
        subtitle={
          warehouse.data ? (
            <LiveIndicator updatedAt={warehouse.dataUpdatedAt} isError={warehouse.isError} />
          ) : undefined
        }
        actions={
          canOperate && (
            <Button
              variant="contained"
              startIcon={<AddBoxOutlined />}
              onClick={() => openLoad(selected && !selected.pallet && selected.kind === 'storage' ? selected.code : null)}
              disabled={!warehouse.data || shuttleBlocked}
            >
              Load pallet
            </Button>
          )
        }
      />

      {shuttle.data && shuttleBlocked && canOperate && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Shuttle {shuttle.data.identifier} is {shuttle.data.status_label.toLowerCase()}. Loading and unloading are
          unavailable until it is back in service.
        </Alert>
      )}

      {warehouse.isError && !warehouse.data && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => warehouse.refetch()}>
              Retry
            </Button>
          }
        >
          {errorMessage(warehouse.error)}
        </Alert>
      )}

      {warehouse.isPending && (
        <Skeleton variant="rounded" height={420} aria-label="Loading warehouse map" />
      )}

      {warehouse.data && summary && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 7, lg: 8 }}>
            <Card>
              <CardContent>
                <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1 }}>
                  <Chip
                    color="error"
                    variant="outlined"
                    label={`Occupied: ${summary.occupied}`}
                    data-testid="summary-occupied"
                  />
                  <Chip color="success" variant="outlined" label={`Free: ${summary.free}`} data-testid="summary-free" />
                  <Chip variant="outlined" label={`Capacity: ${summary.storage_capacity}`} />
                </Stack>
                <Box sx={{ maxWidth: 640, mx: 'auto' }}>
                  <WarehouseGrid locations={locations} selectedCode={selectedCode} onSelect={setSelectedCode} />
                </Box>
                <Box sx={{ mt: 2.5 }}>
                  <MapLegend />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 5, lg: 4 }}>
            <LocationDetails
              location={selected}
              canOperate={canOperate}
              shuttleBlocked={shuttleBlocked}
              onLoadHere={(code) => openLoad(code)}
              onUnload={(location) =>
                location.pallet && setUnloadTarget({ code: location.code, pallet: location.pallet })
              }
            />
          </Grid>
        </Grid>
      )}

      {canOperate && (
        <>
          <LoadPalletDialog
            open={loadOpen}
            onClose={() => setLoadOpen(false)}
            freeLocations={freeLocations}
            initialLocation={loadPreset}
            onLoaded={(pallet) => {
              setLoadOpen(false);
              setSelectedCode(pallet.location);
              notify(`Pallet ${pallet.pallet_number} loaded into ${pallet.location}.`);
            }}
          />
          <UnloadDialog
            target={unloadTarget}
            onClose={() => setUnloadTarget(null)}
            onUnloaded={(pallet) => {
              setUnloadTarget(null);
              notify(`Pallet ${pallet.pallet_number} unloaded from ${pallet.location} to A1.`);
            }}
          />
        </>
      )}
    </>
  );
}
