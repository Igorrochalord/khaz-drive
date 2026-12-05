"use client";

import { Fragment, useEffect, useMemo, useState } from "react";

import { api, ApiError, type SpecField, type SpecKind, type SpecSource, type SpecValue } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fromKpa, pressureLabel, sourceLabel, toKpa, type PressureUnit } from "@/lib/format";

type SpecsResp = { kind: SpecKind; fields: Record<string, SpecValue> };
type Draft = Record<SpecKind, Record<string, string>>;

const KINDS: SpecKind[] = ["factory", "current"];

export function SpecEditor({ vehicleId }: { vehicleId: string }) {
  const { user } = useAuth();
  const pressure = (user?.unit_prefs.pressure ?? "psi") as PressureUnit;

  const [catalog, setCatalog] = useState<SpecField[] | null>(null);
  const [saved, setSaved] = useState<Draft>({ factory: {}, current: {} });
  const [draft, setDraft] = useState<Draft>({ factory: {}, current: {} });
  const [sources, setSources] = useState<Record<string, SpecSource>>({});
  const [savedSources, setSavedSources] = useState<Record<string, SpecSource>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isPressure = (f: SpecField) => f.unit === "kPa";
  const unitLabel = (f: SpecField) => (isPressure(f) ? pressureLabel[pressure] : f.unit);

  const toDisplay = (f: SpecField, v: SpecValue | undefined): string => {
    if (!v) return "";
    if (isPressure(f) && typeof v.value === "number") return String(fromKpa(v.value, pressure));
    return String(v.value);
  };

  async function load(fields: SpecField[]) {
    const [factory, current] = await Promise.all(
      KINDS.map((k) => api<SpecsResp>(`/vehicles/${vehicleId}/specs?kind=${k}`)),
    );
    const next: Draft = { factory: {}, current: {} };
    const src: Record<string, SpecSource> = {};
    for (const f of fields) {
      next.factory[f.key] = toDisplay(f, factory.fields[f.key]);
      next.current[f.key] = toDisplay(f, current.fields[f.key]);
      src[f.key] = current.fields[f.key]?.source ?? "manual";
    }
    setSaved(next);
    setDraft(next);
    setSources(src);
    setSavedSources(src);
  }

  useEffect(() => {
    api<{ items: SpecField[] }>("/catalog/spec-fields", { auth: false })
      .then(async ({ items }) => {
        setCatalog(items);
        await load(items);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Erro ao carregar ficha"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleId, pressure]);

  const groups = useMemo(() => {
    const map = new Map<string, SpecField[]>();
    for (const f of catalog ?? []) map.set(f.group, [...(map.get(f.group) ?? []), f]);
    return [...map.entries()];
  }, [catalog]);

  const parse = (f: SpecField, raw: string): string | number | null => {
    const s = raw.trim();
    if (s === "") return null;
    if (f.type === "number" || f.type === "integer") {
      const n = Number(s.replace(",", "."));
      return isPressure(f) ? toKpa(n, pressure) : n;
    }
    return s;
  };

  const dirty = (kind: SpecKind, key: string) =>
    draft[kind][key] !== saved[kind][key] || (kind === "current" && sources[key] !== savedSources[key]);
  const anyDirty = catalog?.some((f) => KINDS.some((k) => dirty(k, f.key))) ?? false;

  async function save() {
    if (!catalog) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      for (const kind of KINDS) {
        const items = catalog
          .filter((f) => dirty(kind, f.key))
          .map((f) => ({
            field: f.key,
            value: parse(f, draft[kind][f.key]),
            source: kind === "factory" ? "fabrica" : sources[f.key],
          }));
        if (items.length) {
          await api(`/vehicles/${vehicleId}/specs`, { method: "PUT", body: { kind, items } });
        }
      }
      await load(catalog);
      setNotice("Ficha técnica salva.");
    } catch (e) {
      if (e instanceof ApiError && Array.isArray(e.details?.errors)) {
        setError(`${e.message}: ${(e.details.errors as string[]).join("; ")}`);
      } else {
        setError(e instanceof ApiError ? e.message : "Erro ao salvar");
      }
    } finally {
      setSaving(false);
    }
  }

  if (!catalog) return error ? <div className="alert error">{error}</div> : <div className="spinner">Carregando…</div>;

  const input = (f: SpecField, kind: SpecKind) => {
    const value = draft[kind][f.key];
    const onChange = (v: string) => setDraft((d) => ({ ...d, [kind]: { ...d[kind], [f.key]: v } }));
    if (f.type === "enum") {
      return (
        <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${f.label} (${kind})`}>
          <option value="">—</option>
          {f.options.map((o) => (
            <option key={o} value={o}>{o.replaceAll("_", " ")}</option>
          ))}
        </select>
      );
    }
    return (
      <input
        value={value}
        inputMode={f.type === "text" ? "text" : "decimal"}
        onChange={(e) => onChange(e.target.value)}
        aria-label={`${f.label} (${kind})`}
      />
    );
  };

  return (
    <div className="card stack">
      <p className="muted" style={{ margin: 0 }}>
        <strong>Fábrica</strong> é a especificação original; <strong>Atual</strong> é como o veículo está hoje
        (modificações, pneus maiores, lift…). Pressões em {pressureLabel[pressure]}.
      </p>
      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th style={{ width: "26%" }}>Campo</th>
              <th>Fábrica</th>
              <th>Atual</th>
              <th style={{ width: 140 }}>Origem (atual)</th>
            </tr>
          </thead>
          <tbody>
            {groups.map(([group, fields]) => (
              <Fragment key={group}>
                <tr className="spec-group"><th colSpan={4}>{group}</th></tr>
                {fields.map((f) => {
                  const changed =
                    saved.factory[f.key] !== "" && saved.current[f.key] !== "" &&
                    saved.factory[f.key] !== saved.current[f.key];
                  return (
                    <tr key={f.key}>
                      <td>
                        {f.label}
                        {unitLabel(f) && <span className="muted"> ({unitLabel(f)})</span>}
                        {changed && <> <span className="badge changed">modificado</span></>}
                      </td>
                      <td>{input(f, "factory")}</td>
                      <td>{input(f, "current")}</td>
                      <td>
                        <select
                          value={sources[f.key]}
                          onChange={(e) => setSources((s) => ({ ...s, [f.key]: e.target.value as SpecSource }))}
                          aria-label={`Origem de ${f.label}`}
                        >
                          {(["manual", "medido", "estimado", "fabrica"] as SpecSource[]).map((s) => (
                            <option key={s} value={s}>{sourceLabel[s]}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <div className="form-actions" style={{ position: "sticky", bottom: 0, background: "var(--surface)", paddingTop: 12 }}>
        <button className="btn ghost" disabled={!anyDirty || saving} onClick={() => { setDraft(saved); setSources(savedSources); }}>
          Descartar
        </button>
        <button className="btn primary" disabled={!anyDirty || saving} onClick={save}>
          {saving ? "Salvando…" : "Salvar ficha"}
        </button>
      </div>
    </div>
  );
}
