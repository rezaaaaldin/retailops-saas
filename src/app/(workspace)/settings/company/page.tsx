"use client";

import { useEffect, useState } from "react";

export default function CompanySettingsPage() {
  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [currency, setCurrency] = useState("IDR");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/company");
        const data = await res.json();
        if (res.ok && data.company) {
          setName(data.company.name);
          setLogoUrl(data.company.logoUrl ?? "");
          setTimezone(data.company.timezone);
          setCurrency(data.company.currency);
        } else {
          setStatusMsg({
            type: "error",
            text: data?.error?.message ?? "Gagal memuat profil perusahaan.",
          });
        }
      } catch {
        setStatusMsg({ type: "error", text: "Gagal terhubung ke server." });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/company", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, logoUrl, timezone, currency }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: "error",
          text: data?.error?.message ?? "Gagal memperbarui profil.",
        });
        return;
      }
      setStatusMsg({
        type: "success",
        text: "Profil perusahaan berhasil diperbarui.",
      });
    } catch {
      setStatusMsg({ type: "error", text: "Gagal terhubung ke server." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-semibold text-slate-900">
          Profil Perusahaan
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Atur identitas bisnis, zona waktu, dan mata uang operasional tenant.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Memuat profil...</p>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-md border border-slate-200 bg-white p-5"
        >
          {statusMsg && (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-md border px-3 py-2 text-sm ${
                statusMsg.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          <div>
            <label
              htmlFor="company-name"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Nama Perusahaan <span aria-hidden="true">*</span>
            </label>
            <input
              id="company-name"
              name="name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] rounded-md border border-slate-300 px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="logo-url"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              URL Logo (Opsional)
            </label>
            <input
              id="logo-url"
              name="logoUrl"
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[44px] rounded-md border border-slate-300 px-3 py-2 text-base text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="company-timezone"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Zona Waktu <span aria-hidden="true">*</span>
              </label>
              <select
                id="company-timezone"
                name="timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full min-h-[44px] rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900"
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
                htmlFor="company-currency"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Mata Uang <span aria-hidden="true">*</span>
              </label>
              <select
                id="company-currency"
                name="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full min-h-[44px] rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900"
              >
                <option value="IDR">IDR (Rupiah)</option>
                <option value="USD">USD (US Dollar)</option>
                <option value="SGD">SGD (Singapore Dollar)</option>
                <option value="MYR">MYR (Ringgit)</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
