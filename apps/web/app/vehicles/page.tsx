"use client";

import Link from "next/link";
import { useState } from "react";

import { AppShell } from "@/components/AppShell";
import { VehicleCard } from "@/components/VehicleCard";
import { useVehicles } from "@/lib/useVehicles";

function Garage() {
  const [archived, setArchived] = useState(false);
  const { vehicles, error } = useVehicles(archived);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Garagem</h1>
          <p className="muted">{archived ? "Veículos arquivados." : "Todos os seus veículos ativos."}</p>
        </div>
        <div className="row">
          <button className="btn ghost" onClick={() => setArchived((a) => !a)}>
            {archived ? "Ver ativos" : "Ver arquivados"}
          </button>
          <Link href="/vehicles/new" className="btn primary">+ Adicionar veículo</Link>
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}
      {vehicles === null && !error && <div className="spinner">Carregando…</div>}
      {vehicles?.length === 0 && (
        <div className="card empty">
          <p className="muted">{archived ? "Nenhum veículo arquivado." : "Nenhum veículo cadastrado."}</p>
        </div>
      )}
      {vehicles && vehicles.length > 0 && (
        <div className="grid grid-cards">
          {vehicles.map((v) => <VehicleCard key={v.id} vehicle={v} />)}
        </div>
      )}
    </>
  );
}

export default function GaragePage() {
  return (
    <AppShell>
      <Garage />
    </AppShell>
  );
}
