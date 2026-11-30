export type Role = 'admin' | 'auditor' | 'technician';

export interface User {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  display_name: string;
  role: Role;
  is_active: boolean;
  date_joined: string;
  last_login: string | null;
  /** False for admin accounts, which are provisioned outside the API. */
  managed_by_api: boolean;
}

export interface LoginResponse {
  token: string;
  expires_at: string;
  user: User;
}

export type PalletStatus = 'in_stock' | 'unloaded';

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string;
  status: PalletStatus;
  loaded_at: string;
  loaded_by: string | null;
  unloaded_at: string | null;
  unloaded_by: string | null;
}

export type LocationKind = 'transfer' | 'storage';

export interface WarehouseLocation {
  code: string;
  column: string;
  row: number;
  kind: LocationKind;
  pallet: Pallet | null;
}

export interface StockSummary {
  storage_capacity: number;
  occupied: number;
  free: number;
  utilization_percent: number;
  units_in_stock: number;
  distinct_products: number;
}

export interface WarehouseState {
  locations: WarehouseLocation[];
  summary: StockSummary;
}

export interface LoadPalletInput {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string;
}

export interface UnloadPalletInput {
  location: string;
  pallet_id: number;
}

export type ShuttleStatus = 'idle' | 'busy' | 'charging' | 'maintenance' | 'offline';

export interface Shuttle {
  identifier: string;
  status: ShuttleStatus;
  status_label: string;
  battery_percent: number;
  accepts_transfers: boolean;
  last_activity_at: string | null;
  updated_at: string;
}

export interface HistoryPoint {
  date: string;
  occupied: number;
  free: number;
  loads: number;
  unloads: number;
  is_today: boolean;
}

export interface Dashboard {
  summary: StockSummary;
  history: HistoryPoint[];
  time_zone: string;
  history_definition: string;
}

export interface StockMovement {
  id: number;
  kind: 'load' | 'unload';
  pallet: number;
  pallet_number: string;
  product_name: string;
  location: string;
  performed_by_username: string;
  occurred_at: string;
}

export interface CreateUserInput {
  username: string;
  first_name: string;
  last_name: string;
  role: Exclude<Role, 'admin'>;
  password: string;
}

export interface UpdateUserInput {
  first_name?: string;
  last_name?: string;
  role?: Exclude<Role, 'admin'>;
  is_active?: boolean;
}
