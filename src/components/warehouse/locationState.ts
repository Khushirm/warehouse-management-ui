import type { WarehouseLocation } from '../../api/types';

export type LocationState = 'transfer' | 'free' | 'occupied';

export function locationState(location: WarehouseLocation): LocationState {
  if (location.kind === 'transfer') return 'transfer';
  return location.pallet ? 'occupied' : 'free';
}

export const STATE_LABEL: Record<LocationState, string> = {
  transfer: 'Transfer point',
  free: 'Free',
  occupied: 'Occupied',
};

export function describeLocation(location: WarehouseLocation): string {
  const state = locationState(location);
  if (state === 'transfer') return `${location.code}: transfer point, pallets enter and leave here`;
  if (state === 'free') return `${location.code}: free storage location`;
  return `${location.code}: occupied by pallet ${location.pallet?.pallet_number}`;
}
