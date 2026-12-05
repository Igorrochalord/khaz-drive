"use client";

import { useRouter } from "next/navigation";

import { AppShell } from "@/components/AppShell";
import { VehicleForm } from "@/components/VehicleForm";
import { api, type Vehicle } from "@/lib/api";

function NewVehicle() {
  const router = useRouter();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Novo veículo</h1>
          <p className="muted">A ficha técnica completa é preenchida na página do veículo.</p>
        </div>
      </div>
      <VehicleForm
        submitLabel="Cadastrar"
        showOdometer
        onCancel={() => router.back()}
        onSubmit={async (data) => {
          const v = await api<Vehicle>("/vehicles", {
            method: "POST",
            body: { id: crypto.randomUUID(), ...data },
          });
          router.replace(`/vehicles/${v.id}`);
        }}
      />
    </>
  );
}

export default function NewVehiclePage() {
  return (
    <AppShell>
      <NewVehicle />
    </AppShell>
  );
}
