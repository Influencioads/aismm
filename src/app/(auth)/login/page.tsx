"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, Sparkles } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        password: form.get("password"),
      }),
    });
    let data: { error?: string } = {};
    try {
      data = await response.json();
    } catch {
      data = { error: "Login failed because the server returned an invalid response." };
    }
    setLoading(false);
    if (!response.ok) {
      setError(data.error || "Login failed.");
      return;
    }
    router.push("/dashboard");
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <section className="hidden overflow-hidden bg-black md:block">
        <div className="relative flex h-full items-center px-16">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,45,170,0.46),transparent_28%),radial-gradient(circle_at_75%_70%,rgba(255,92,199,0.22),transparent_32%)]" />
          <div className="relative max-w-xl text-white">
            <div className="mb-8 flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-lg bg-primary text-white shadow-glow">
                <Sparkles />
              </div>
              <div>
                <h1 className="text-3xl font-extrabold">Influencio AI SMM Tool</h1>
                <p className="font-semibold text-white/75">Internal Social Media Studio</p>
              </div>
            </div>
            <h2 className="text-5xl font-extrabold leading-tight">Generate branded social creatives without the busywork.</h2>
            <p className="mt-6 text-lg text-white/80">Private admin access for your agency team. No public signup, no subscriptions, no client portal.</p>
          </div>
        </div>
      </section>

      <main className="flex items-center justify-center bg-surface px-5">
        <form onSubmit={onSubmit} className="glass-card w-full max-w-md rounded-xl p-8 shadow-panel">
          <div className="mb-8">
            <div className="mb-5 inline-grid h-12 w-12 place-items-center rounded-lg gold-gradient text-white">
              <Sparkles />
            </div>
            <h2 className="text-3xl font-extrabold text-ink">Welcome back</h2>
            <p className="mt-2 text-sm text-muted">Use your internal employee credentials.</p>
          </div>

          <label className="label" htmlFor="email">Email</label>
          <div className="relative mb-4">
            <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
            <input className="input h-12 !pl-12 text-base" id="email" name="email" type="email" defaultValue="admin@influencioads.com" />
          </div>

          <label className="label" htmlFor="password">Password</label>
          <div className="relative mb-5">
            <Lock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
            <input className="input h-12 !pl-12 text-base" id="password" name="password" type="password" autoComplete="current-password" />
          </div>

          {error ? <p className="mb-4 rounded-lg border border-red-500/30 bg-red-950/40 px-3 py-2 text-sm font-semibold text-red-200">{error}</p> : null}

          <button className="btn-primary w-full" disabled={loading}>
            {loading ? "Signing in..." : "Login to Dashboard"}
          </button>
        </form>
      </main>
    </div>
  );
}
