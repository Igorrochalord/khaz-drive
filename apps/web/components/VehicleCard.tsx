import Link from "next/link";

import type { Vehicle } from "@/lib/api";
import { km, vehicleSubtitle, vehicleTitle } from "@/lib/format";

export function ConnectionBadge({ mode }: { mode: Vehicle["connection_mode"] }) {
  return <span className={`badge ${mode}`}>{mode === "obd" ? "OBD-II" : "Manual"}</span>;
}

export function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  return (
    <Link href={`/vehicles/${vehicle.id}`} className="card vehicle-card">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2>{vehicleTitle(vehicle)}</h2>
        <ConnectionBadge mode={vehicle.connection_mode} />
      </div>
      <div className="muted">{vehicleSubtitle(vehicle)}</div>
      <div>
        <h3>Hodômetro</h3>
        <div className="odo">{km(vehicle.current_odometer_km)}</div>
      </div>
    </Link>
  );
}
