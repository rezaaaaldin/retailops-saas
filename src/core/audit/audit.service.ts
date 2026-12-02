import { prisma } from "@/core/db/prisma";
import type { Prisma } from "@prisma/client";

const SENSITIVE_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "secret",
  "auth_secret",
  "cookie",
]);

export function sanitizeAuditMetadata(
  input: Record<string, unknown> | undefined
): Prisma.InputJsonValue | undefined {
  if (!input) return undefined;

  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      clean[key] = "[REDACTED]";
      continue;
    }
    if (value && typeof value === "object" && !Array.isArray(value)) {
      clean[key] = sanitizeAuditMetadata(value as Record<string, unknown>);
    } else {
      clean[key] = value;
    }
  }
  return clean as Prisma.InputJsonValue;
}

export interface RecordAuditParams {
  tenantId: string;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  metadata?: Record<string, unknown>;
}

export async function recordAuditLog(
  params: RecordAuditParams,
  tx?: Prisma.TransactionClient
) {
  const db = tx ?? prisma;
  return db.auditLog.create({
    data: {
      tenantId: params.tenantId,
      actorId: params.actorId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      summary: params.summary,
      metadata: sanitizeAuditMetadata(params.metadata),
    },
  });
}
