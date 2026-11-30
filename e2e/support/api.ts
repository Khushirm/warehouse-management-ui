import { expect, request, type APIRequestContext, type APIResponse } from '@playwright/test';

import { API_BASE_URL, credentials, uniqueBarcode, uniqueId, type Credentials, type RoleName } from './env';

export interface PalletDto {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string;
  status: 'in_stock' | 'unloaded';
}

export interface LocationDto {
  code: string;
  kind: 'transfer' | 'storage';
  pallet: PalletDto | null;
}

export interface WarehouseDto {
  locations: LocationDto[];
  summary: { occupied: number; free: number; storage_capacity: number };
}

/** Thin API client used to arrange and verify state directly against the backend. */
export class ApiClient {
  private constructor(
    readonly context: APIRequestContext,
    readonly username: string,
  ) {}

  static async anonymous(): Promise<APIRequestContext> {
    return request.newContext({ baseURL: API_BASE_URL });
  }

  static async login(creds: Credentials): Promise<ApiClient> {
    const anon = await ApiClient.anonymous();
    const response = await anon.post('/api/auth/login/', { data: creds });
    if (!response.ok()) {
      const body = await response.text();
      await anon.dispose();
      throw new Error(`API login failed for ${creds.username}: ${response.status()} ${body}`);
    }
    const { token } = await response.json();
    await anon.dispose();
    const context = await request.newContext({
      baseURL: API_BASE_URL,
      extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    });
    return new ApiClient(context, creds.username);
  }

  static async as(role: RoleName): Promise<ApiClient> {
    return ApiClient.login(credentials(role));
  }

  async dispose(): Promise<void> {
    await this.context.dispose();
  }

  async json<T>(response: APIResponse): Promise<T> {
    expect(response.ok(), `${response.url()} -> ${response.status()} ${await response.text()}`).toBeTruthy();
    return (await response.json()) as T;
  }

  async warehouse(): Promise<WarehouseDto> {
    return this.json(await this.context.get('/api/warehouse/'));
  }

  async location(code: string): Promise<LocationDto> {
    const state = await this.warehouse();
    const found = state.locations.find((l) => l.code === code);
    if (!found) throw new Error(`Unknown location ${code}`);
    return found;
  }

  async freeLocations(): Promise<string[]> {
    const state = await this.warehouse();
    return state.locations.filter((l) => l.kind === 'storage' && !l.pallet).map((l) => l.code);
  }

  /** A free location, preferring the end of the grid; fails clearly if the warehouse is full. */
  async takeFreeLocation(exclude: string[] = []): Promise<string> {
    const free = (await this.freeLocations()).filter((code) => !exclude.includes(code));
    if (free.length === 0) throw new Error('No free storage location available for this test.');
    return free[free.length - 1];
  }

  loadRaw(data: Record<string, unknown>): Promise<APIResponse> {
    return this.context.post('/api/stock/load/', { data });
  }

  async load(location: string, overrides: Partial<PalletDto> = {}): Promise<PalletDto> {
    return this.json(
      await this.loadRaw({
        pallet_number: uniqueId(),
        barcode: uniqueBarcode(),
        product_name: 'E2E test goods',
        quantity: 12,
        location,
        ...overrides,
      }),
    );
  }

  unloadRaw(location: string, palletId: number): Promise<APIResponse> {
    return this.context.post('/api/stock/unload/', { data: { location, pallet_id: palletId } });
  }

  /** Best-effort cleanup: unload a pallet if it is still where we left it. */
  async unloadIfPresent(pallet: { id: number; location: string }): Promise<void> {
    const location = await this.location(pallet.location);
    if (location.pallet?.id === pallet.id) {
      await this.unloadRaw(pallet.location, pallet.id);
    }
  }
}
