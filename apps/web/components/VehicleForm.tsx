"use client";

import { useState, type FormEvent } from "react";

import { ApiError, type ConnectionMode, type Vehicle, type VehicleInput } from "@/lib/api";

type Props = {
  initial?: Vehicle;
  submitLabel: string;
  showOdometer?: boolean;
  onSubmit: (data: VehicleInput) => Promise<void>;
  onCancel?: () => void;
};

const empty = (s: string) => (s.trim() === "" ? null : s.trim());

export function VehicleForm({ initial, submitLabel, showOdometer, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState({
    nickname: initial?.nickname ?? "",
    make: initial?.make ?? "",
    model: initial?.model ?? "",
    year: initial ? String(initial.year) : "",
    trim: initial?.trim ?? "",
    plate: initial?.plate ?? "",
    vin: initial?.vin ?? "",
    connection_mode: (initial?.connection_mode ?? "manual") as ConnectionMode,
    notes: initial?.notes ?? "",
    odometer: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        nickname: empty(form.nickname),
        make: form.make.trim(),
        model: form.model.trim(),
        year: Number(form.year),
        trim: empty(form.trim),
        plate: empty(form.plate)?.toUpperCase() ?? null,
        vin: empty(form.vin)?.toUpperCase() ?? null,
        connection_mode: form.connection_mode,
        notes: empty(form.notes),
        ...(showOdometer && form.odometer ? { initial_odometer_km: Number(form.odometer) } : {}),
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erro ao salvar");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="card">
      {error && <div className="alert error" style={{ marginBottom: 16 }}>{error}</div>}
      <div className="form-grid">
        <label className="field">
          Marca *
          <input required value={form.make} onChange={set("make")} placeholder="Jeep" />
        </label>
        <label className="field">
          Modelo *
          <input required value={form.model} onChange={set("model")} placeholder="Cherokee" />
        </label>
        <label className="field">
          Ano *
          <input required type="number" min={1886} max={2100} value={form.year} onChange={set("year")} placeholder="1998" />
        </label>
        <label className="field">
          Versão
          <input value={form.trim} onChange={set("trim")} placeholder="Sport 4.0" />
        </label>
        <label className="field">
          Apelido
          <input value={form.nickname} onChange={set("nickname")} placeholder="Cherokee da trilha" />
        </label>
        <label className="field">
          Conexão
          <select value={form.connection_mode} onChange={set("connection_mode")}>
            <option value="manual">Manual (sem OBD-II)</option>
            <option value="obd">OBD-II</option>
          </select>
        </label>
        <label className="field">
          Placa
          <input value={form.plate} onChange={set("plate")} maxLength={16} />
        </label>
        <label className="field">
          Chassi (VIN)
          <input value={form.vin} onChange={set("vin")} maxLength={32} />
        </label>
        {showOdometer && (
          <label className="field">
            Quilometragem atual
            <input type="number" min={0} value={form.odometer} onChange={set("odometer")} placeholder="245000" />
          </label>
        )}
      </div>
      <label className="field" style={{ marginTop: 14 }}>
        Observações
        <textarea rows={3} value={form.notes} onChange={set("notes")} />
      </label>
      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn ghost" onClick={onCancel}>
            Cancelar
          </button>
        )}
        <button className="btn primary" disabled={saving}>
          {saving ? "Salvando…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
