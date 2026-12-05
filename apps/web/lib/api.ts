export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

const ACCESS_KEY = "khaz.access";
const REFRESH_KEY = "khaz.refresh";

// TODO(segurança): migrar para cookies httpOnly antes do uso multiusuário.
export const tokens = {
  get access() {
    return typeof window === "undefined" ? null : localStorage.getItem(ACCESS_KEY);
  },
  get refresh() {
    return typeof window === "undefined" ? null : localStorage.getItem(REFRESH_KEY);
  },
  set(pair: { access_token: string; refresh_token: string }) {
    localStorage.setItem(ACCESS_KEY, pair.access_token);
    localStorage.setItem(REFRESH_KEY, pair.refresh_token);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

type Options = { method?: string; body?: unknown; auth?: boolean };

async function rawRequest(path: string, { method = "GET", body, auth = true }: Options) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && tokens.access) headers.Authorization = `Bearer ${tokens.access}`;
  return fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

let refreshing: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  const refresh = tokens.refresh;
  if (!refresh) return false;
  refreshing ??= (async () => {
    try {
      const resp = await rawRequest("/auth/refresh", {
        method: "POST",
        body: { refresh_token: refresh },
        auth: false,
      });
      if (!resp.ok) return false;
      tokens.set(await resp.json());
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  let resp: Response;
  try {
    resp = await rawRequest(path, options);
    if (resp.status === 401 && options.auth !== false && (await tryRefresh())) {
      resp = await rawRequest(path, options);
    }
  } catch {
    throw new ApiError(0, "network_error", "Não foi possível conectar à API");
  }

  if (resp.status === 204) return undefined as T;
  const data = await resp.json().catch(() => null);
  if (!resp.ok) {
    const err = data?.error ?? {};
    throw new ApiError(resp.status, err.code ?? "unknown", err.message ?? "Erro inesperado", err.details);
  }
  return data as T;
}

// ---------- tipos da API ----------

export type UnitPrefs = {
  distance: "km" | "mi";
  volume: "l" | "gal";
  consumption: "km_l" | "l_100km" | "mpg";
  temperature: "c" | "f";
  pressure: "psi" | "bar" | "kpa";
};

export type User = {
  id: string;
  email: string;
  name: string;
  locale: string;
  unit_prefs: UnitPrefs;
  created_at: string;
};

export type ConnectionMode = "obd" | "manual";

export type Vehicle = {
  id: string;
  nickname: string | null;
  make: string;
  model: string;
  year: number;
  trim: string | null;
  vin: string | null;
  plate: string | null;
  connection_mode: ConnectionMode;
  notes: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  current_odometer_km: number | null;
};

export type VehicleInput = {
  nickname?: string | null;
  make: string;
  model: string;
  year: number;
  trim?: string | null;
  vin?: string | null;
  plate?: string | null;
  connection_mode: ConnectionMode;
  notes?: string | null;
  initial_odometer_km?: number | null;
};

export type SpecField = {
  key: string;
  group: string;
  label: string;
  type: "number" | "integer" | "text" | "enum";
  unit: string | null;
  options: string[];
};

export type SpecKind = "factory" | "current";
export type SpecSource = "fabrica" | "manual" | "medido" | "estimado";

export type SpecValue = {
  value: string | number;
  unit: string | null;
  source: SpecSource;
  valid_from: string;
};

export type OdometerReading = {
  id: string;
  read_at: string;
  odometer_km: number;
  source: string;
  note: string | null;
};
