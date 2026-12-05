"use client";

import { useEffect, useState } from "react";

import { api, ApiError, type Vehicle } from "./api";

export function useVehicles(archived = false) {
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setVehicles(null);
    api<{ items: Vehicle[] }>(`/vehicles?archived=${archived}`)
      .then((r) => alive && setVehicles(r.items))
      .catch((e) => alive && setError(e instanceof ApiError ? e.message : "Erro ao carregar veículos"));
    return () => {
      alive = false;
    };
  }, [archived]);

  return { vehicles, error };
}
