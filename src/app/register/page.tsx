"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Store } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [companyName, setCompanyName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [currency, setCurrency] = useState("IDR");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          ownerName,
          email,
          password,
          timezone,
          currency,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Gagal membuat workspace.");
        return;
      }

      router.push("/overview");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f6f4] px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-[#e5ebe8] bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0d7a4e] text-white">
            <Store className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0d7a4e]">
              RetailOps
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              Buat Workspace Perusahaan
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
              htmlFor="companyName"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Nama Perusahaan <span aria-hidden="true">*</span>
            </label>
            <input
              id="companyName"
              name="companyName"
              type="text"
              required
              minLength={2}
              autoComplete="organization"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="ownerName"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Nama Lengkap Owner <span aria-hidden="true">*</span>
            </label>
            <input
              id="ownerName"
              name="ownerName"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Email <span aria-hidden="true">*</span>
            </label>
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
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Password <span aria-hidden="true">*</span>
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              aria-describedby="password-help"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
            />
            <p id="password-help" className="mt-1 text-xs text-[#5f6c66]">
              Minimal 8 karakter.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="timezone"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Zona Waktu
              </label>
              <select
                id="timezone"
                name="timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
              >
                <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                <option value="Asia/Singapore">Asia/Singapore</option>
                <option value="UTC">UTC</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="currency"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Mata Uang
              </label>
              <select
                id="currency"
                name="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-base text-slate-900"
              >
                <option value="IDR">IDR (Rupiah)</option>
                <option value="USD">USD (US Dollar)</option>
                <option value="SGD">SGD (Singapore Dollar)</option>
                <option value="MYR">MYR (Ringgit)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-xl bg-[#0d7a4e] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0a633f] disabled:opacity-60"
          >
            {submitting ? "Menyiapkan Workspace..." : "Buat Workspace"}
          </button>
        </form>

        <p className="mt-6 border-t border-[#e5ebe8] pt-4 text-center text-sm text-[#5f6c66]">
          Sudah memiliki akun?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#0d7a4e] underline underline-offset-4 hover:text-[#0a633f]"
          >
            Masuk di sini
          </Link>
        </p>
      </div>
    </main>
  );
}
