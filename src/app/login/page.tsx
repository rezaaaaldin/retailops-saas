"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Lock, Mail, Store } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Gagal masuk. Periksa data Anda.");
        return;
      }

      if (data.activeTenantId) {
        router.push("/overview");
      } else {
        router.push("/workspaces");
      }
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f6f4] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#e5ebe8] bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0d7a4e] text-white">
            <Store className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0d7a4e]">
              RetailOps
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              Masuk ke Workspace
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Email <span aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white py-2 pr-3 pl-9 text-base text-slate-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Password <span aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white py-2 pr-11 pl-9 text-base text-slate-900"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={
                  showPassword ? "Sembunyikan password" : "Tampilkan password"
                }
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-xl bg-[#0d7a4e] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0a633f] disabled:opacity-60"
          >
            {submitting ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <p className="mt-6 border-t border-[#e5ebe8] pt-4 text-center text-sm text-[#5f6c66]">
          Belum memiliki workspace?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#0d7a4e] underline underline-offset-4 hover:text-[#0a633f]"
          >
            Daftarkan perusahaan
          </Link>
        </p>

        <div className="mt-5 rounded-xl border border-[#e5ebe8] bg-[#f8faf9] p-3.5 text-xs text-slate-700">
          <p className="font-semibold text-slate-900">
            Akun Demo (Password: DemoRetailOps123!)
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {[
              {
                label: "Nusantara Mart • Owner",
                email: "owner@nusantara-demo.id",
              },
              {
                label: "Nusantara Mart • Staff",
                email: "staff@nusantara-demo.id",
              },
              {
                label: "Urban Living • Owner",
                email: "owner@urbanliving-demo.id",
              },
              {
                label: "Urban Living • Admin",
                email: "admin@urbanliving-demo.id",
              },
            ].map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => {
                  setEmail(demo.email);
                  setPassword("DemoRetailOps123!");
                }}
                className="rounded-lg border border-[#d5ded9] bg-white px-2.5 py-1.5 text-left font-medium text-slate-700 hover:border-[#0d7a4e] hover:bg-[#e6f4ee] hover:text-[#0d7a4e]"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
