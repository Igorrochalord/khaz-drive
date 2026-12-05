import type { Vehicle } from "./api";

const nf = new Intl.NumberFormat("pt-BR");

export function km(value: number | null | undefined): string {
  return value == null ? "—" : `${nf.format(value)} km`;
}

export function vehicleTitle(v: Pick<Vehicle, "nickname" | "make" | "model" | "year">): string {
  return v.nickname || `${v.make} ${v.model}`;
}

export function vehicleSubtitle(v: Pick<Vehicle, "make" | "model" | "year" | "trim">): string {
  return [v.make, v.model, v.trim, v.year].filter(Boolean).join(" · ");
}

export function date(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR");
}

export const sourceLabel: Record<string, string> = {
  fabrica: "Fábrica",
  manual: "Manual",
  medido: "Medido",
  estimado: "Estimado",
};

// Pressão: guardada em kPa; exibida conforme a preferência do usuário.
const KPA_PER = { kpa: 1, bar: 100, psi: 6.894757 } as const;
export type PressureUnit = keyof typeof KPA_PER;

export function fromKpa(kpa: number, unit: PressureUnit): number {
  return Math.round((kpa / KPA_PER[unit]) * 10) / 10;
}

export function toKpa(value: number, unit: PressureUnit): number {
  return Math.round(value * KPA_PER[unit] * 10) / 10;
}

export const pressureLabel: Record<PressureUnit, string> = { kpa: "kPa", bar: "bar", psi: "psi" };
