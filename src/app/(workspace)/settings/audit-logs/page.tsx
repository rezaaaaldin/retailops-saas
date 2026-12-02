import { requireTenantContext } from "@/core/tenant/context";
import { listAuditLogs } from "@/modules/company/company.service";

export default async function AuditLogsPage() {
  const ctx = await requireTenantContext();
  const logs = await listAuditLogs(ctx);

  const formatter = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: ctx.timezone,
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-semibold text-slate-900">Audit Log</h1>
        <p className="mt-1 text-sm text-slate-600">
          Catatan aktivitas penting pada workspace (zona waktu: {ctx.timezone}).
        </p>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Tabel riwayat audit log"
        className="table-region"
      >
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Waktu
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Aktor
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Aksi
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Ringkasan
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-4 text-slate-500">
                  Belum ada catatan audit.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-600">
                    {formatter.format(new Date(log.createdAt))}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-700">
                    {log.actor?.email ?? "Sistem"}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-800">
                    {log.action}
                  </td>
                  <td className="px-4 py-2.5 text-sm text-slate-800">
                    {log.summary}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
