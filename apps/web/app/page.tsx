"use client";

import Link from "next/link";

import { AppShell } from "@/components/AppShell";
import { VehicleCard } from "@/components/VehicleCard";
import { useAuth } from "@/lib/auth";
import { useVehicles } from "@/lib/useVehicles";

function Dashboard() {
  const { user } = useAuth();
  const { vehicles, error } = useVehicles();

  const total = vehicles?.length ?? 0;
  const obd = vehicles?.filter((v) => v.connection_mode === "obd").length ?? 0;
  const totalKm = vehicles?.reduce((sum, v) => sum + (v.current_odometer_km ?? 0), 0) ?? 0;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Olá, {user?.name.split(" ")[0]}</h1>
          <p className="muted">Visão geral da sua garagem.</p>
        </div>
        <Link href="/vehicles/new" className="btn primary">+ Adicionar veículo</Link>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="grid grid-tiles" style={{ marginBottom: 28 }}>
        <div className="card tile">
          <h3>Veículos</h3>
          <div className="tile-value">{vehicles ? total : "—"}</div>
          <div className="tile-sub">ativos na garagem</div>
        </div>
        <div className="card tile">
          <h3>Conectados</h3>
          <div className="tile-value">{vehicles ? obd : "—"}</div>
          <div className="tile-sub">com OBD-II · {vehicles ? total - obd : "—"} manuais</div>
        </div>
        <div className="card tile">
          <h3>Km registrados</h3>
          <div className="tile-value">{vehicles ? totalKm.toLocaleString("pt-BR") : "—"}</div>
          <div className="tile-sub">soma dos hodômetros</div>
        </div>
        <div className="card tile">
          <h3>Alertas</h3>
          <div className="tile-value muted">—</div>
          <div className="tile-sub">manutenção chega na Etapa 03</div>
        </div>
      </div>

      <h3 style={{ marginBottom: 12 }}>Seus veículos</h3>
      {vehicles === null && !error && <div className="spinner">Carregando…</div>}
      {vehicles?.length === 0 && (
        <div className="card empty">
          <h2>Nenhum veículo ainda</h2>
          <p className="muted">Cadastre seu primeiro veículo — com OBD-II ou manualmente, se for antigo.</p>
          <Link href="/vehicles/new" className="btn primary">Cadastrar veículo</Link>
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

export default function Home() {
  return (
    <AppShell>
      <Dashboard />
    </AppShell>
  );
}
