"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useRequireAuth } from "@/lib/auth";

const SOON = ["Manutenção", "Combustível", "Telemetria", "Desempenho", "Rotas", "Off-road", "Relatórios"];

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">K</span>
      KHAZ DRIVE
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useRequireAuth();
  const pathname = usePathname();

  if (loading || !user) return <div className="spinner">Carregando…</div>;

  const link = (href: string, label: string, exact = false) => {
    const active = exact ? pathname === href : pathname.startsWith(href);
    return (
      <Link href={href} className={active ? "active" : undefined}>
        {label}
      </Link>
    );
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <nav className="nav" aria-label="Principal">
          {link("/", "Painel", true)}
          {link("/vehicles", "Garagem")}
          <div className="nav-label">Em breve</div>
          {SOON.map((label) => (
            <span key={label}>
              {label} <em className="soon">em breve</em>
            </span>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div>{user.name}</div>
          <div className="muted" style={{ fontSize: "0.8rem", marginBottom: 8 }}>{user.email}</div>
          <button className="btn ghost" style={{ minHeight: 34, padding: "0 12px" }} onClick={logout}>
            Sair
          </button>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
