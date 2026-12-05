"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import { api, ApiError, type OdometerReading } from "@/lib/api";
import { date, km } from "@/lib/format";

export function OdometerPanel({ vehicleId, onChange }: { vehicleId: string; onChange: () => void }) {
  const [items, setItems] = useState<OdometerReading[] | null>(null);
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [needsNote, setNeedsNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<{ items: OdometerReading[] }>(`/vehicles/${vehicleId}/odometer`)
      .then((r) => setItems(r.items))
      .catch((e) => setError(e instanceof ApiError ? e.message : "Erro ao carregar"));
  }, [vehicleId]);

  useEffect(load, [load]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/vehicles/${vehicleId}/odometer`, {
        method: "POST",
        body: { odometer_km: Number(value), note: note.trim() || null },
      });
      setValue("");
      setNote("");
      setNeedsNote(false);
      load();
      onChange();
    } catch (err) {
      if (err instanceof ApiError && err.code === "odometer_decrease_requires_note") setNeedsNote(true);
      setError(err instanceof ApiError ? err.message : "Erro ao salvar");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <form className="card" onSubmit={submit}>
        <h2 style={{ marginBottom: 14 }}>Nova leitura</h2>
        {error && <div className="alert error" style={{ marginBottom: 14 }}>{error}</div>}
        <div className="form-grid">
          <label className="field">
            Quilometragem (km)
            <input required type="number" min={0} value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
          <label className="field">
            Observação {needsNote && <strong style={{ color: "var(--warn)" }}>(obrigatória)</strong>}
            <input
              required={needsNote}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={needsNote ? "Ex.: troca do painel de instrumentos" : "Opcional"}
            />
          </label>
        </div>
        <div className="form-actions">
          <button className="btn primary" disabled={busy}>{busy ? "Salvando…" : "Registrar"}</button>
        </div>
      </form>

      <div className="card">
        <h2 style={{ marginBottom: 10 }}>Histórico</h2>
        {items === null ? (
          <div className="spinner">Carregando…</div>
        ) : items.length === 0 ? (
          <p className="muted">Nenhuma leitura registrada.</p>
        ) : (
          <table>
            <thead>
              <tr><th>Data</th><th>Quilometragem</th><th>Observação</th></tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id}>
                  <td>{date(r.read_at)}</td>
                  <td className="mono">{km(r.odometer_km)}</td>
                  <td className="muted">{r.note ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
