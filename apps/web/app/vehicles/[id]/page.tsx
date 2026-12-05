"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/AppShell";
import { OdometerPanel } from "@/components/OdometerPanel";
import { SpecEditor } from "@/components/SpecEditor";
import { ConnectionBadge } from "@/components/VehicleCard";
import { VehicleForm } from "@/components/VehicleForm";
import { api, ApiError, type Vehicle } from "@/lib/api";
import { km, vehicleSubtitle, vehicleTitle } from "@/lib/format";

type Tab = "specs" | "odometer" | "data";
const TABS: [Tab, string][] = [
  ["specs", "Ficha técnica"],
  ["odometer", "Hodômetro"],
  ["data", "Dados do veículo"],
];

function VehicleDetail() {
  const { id } = useParams<{ id: string }>();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("specs");

  const load = useCallback(() => {
    api<Vehicle>(`/vehicles/${id}`)
      .then(setVehicle)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Erro ao carregar"));
  }, [id]);

  useEffect(load, [load]);

  if (error) return <div className="alert error">{error} — <Link href="/vehicles">voltar à garagem</Link></div>;
  if (!vehicle) return <div className="spinner">Carregando…</div>;

  const archived = vehicle.archived_at !== null;

  async function toggleArchive() {
    if (!archived && !confirm("Arquivar este veículo? O histórico é mantido e você pode restaurá-lo depois.")) return;
    setVehicle(await api<Vehicle>(`/vehicles/${id}/${archived ? "unarchive" : "archive"}`, { method: "POST" }));
  }

  return (
    <>
      <div className="page-head">
        <div>
          <Link href="/vehicles" className="muted" style={{ fontSize: "0.85rem" }}>← Garagem</Link>
          <div className="row" style={{ marginTop: 6 }}>
            <h1>{vehicleTitle(vehicle)}</h1>
            <ConnectionBadge mode={vehicle.connection_mode} />
            {archived && <span className="badge">Arquivado</span>}
          </div>
          <p className="muted">{vehicleSubtitle(vehicle)}</p>
        </div>
        <div className="card tile" style={{ padding: "12px 18px", minWidth: 200 }}>
          <h3>Hodômetro</h3>
          <div className="mono" style={{ fontSize: "1.5rem" }}>{km(vehicle.current_odometer_km)}</div>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "specs" && <SpecEditor vehicleId={id} />}
      {tab === "odometer" && <OdometerPanel vehicleId={id} onChange={load} />}
      {tab === "data" && (
        <div className="stack">
          <VehicleForm
            key={vehicle.updated_at}
            initial={vehicle}
            submitLabel="Salvar alterações"
            onSubmit={async (data) => {
              setVehicle(await api<Vehicle>(`/vehicles/${id}`, { method: "PATCH", body: data }));
            }}
          />
          <div className="card row" style={{ justifyContent: "space-between" }}>
            <div>
              <h2>{archived ? "Restaurar veículo" : "Arquivar veículo"}</h2>
              <p className="muted" style={{ margin: "4px 0 0" }}>
                {archived ? "Volta a aparecer na garagem." : "Some da garagem, mas todo o histórico é mantido."}
              </p>
            </div>
            <button className={`btn ${archived ? "" : "danger"}`} onClick={toggleArchive}>
              {archived ? "Restaurar" : "Arquivar"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default function VehiclePage() {
  return (
    <AppShell>
      <VehicleDetail />
    </AppShell>
  );
}
