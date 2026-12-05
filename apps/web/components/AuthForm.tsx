"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { Brand } from "@/components/AppShell";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { user, loading, login, register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/");
  }, [loading, user, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(name, email, password);
      router.replace("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erro inesperado");
      setBusy(false);
    }
  }

  const isLogin = mode === "login";
  return (
    <div className="auth-wrap">
      <form className="card auth-card stack" onSubmit={submit}>
        <Brand />
        <div>
          <h1>{isLogin ? "Entrar" : "Criar conta"}</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {isLogin ? "Acesse sua garagem digital." : "Comece cadastrando seus veículos."}
          </p>
        </div>
        {error && <div className="alert error">{error}</div>}
        {!isLogin && (
          <label className="field">
            Nome
            <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
        )}
        <label className="field">
          E-mail
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label className="field">
          Senha {!isLogin && <span>(mínimo 8 caracteres)</span>}
          <input
            required
            type="password"
            minLength={isLogin ? undefined : 8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isLogin ? "current-password" : "new-password"}
          />
        </label>
        <button className="btn primary" disabled={busy}>
          {busy ? "Aguarde…" : isLogin ? "Entrar" : "Criar conta"}
        </button>
        <p className="muted" style={{ margin: 0, fontSize: "0.9rem", textAlign: "center" }}>
          {isLogin ? (
            <>Não tem conta? <Link href="/register" style={{ color: "var(--accent)" }}>Criar conta</Link></>
          ) : (
            <>Já tem conta? <Link href="/login" style={{ color: "var(--accent)" }}>Entrar</Link></>
          )}
        </p>
      </form>
    </div>
  );
}
