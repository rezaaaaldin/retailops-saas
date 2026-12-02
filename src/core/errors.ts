import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class AppError extends Error {
  constructor(
    public readonly code:
      | "UNAUTHORIZED"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "VALIDATION_ERROR"
      | "CONFLICT"
      | "INTERNAL_ERROR",
    message: string,
    public readonly statusCode: number,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function unauthorized(message = "Autentikasi diperlukan.") {
  return new AppError("UNAUTHORIZED", message, 401);
}

export function forbidden(message = "Anda tidak memiliki izin untuk aksi ini.") {
  return new AppError("FORBIDDEN", message, 403);
}

export function notFound(message = "Data tidak ditemukan.") {
  return new AppError("NOT_FOUND", message, 404);
}

export function validationError(message: string, details?: unknown) {
  return new AppError("VALIDATION_ERROR", message, 400, details);
}

export function conflict(message: string) {
  return new AppError("CONFLICT", message, 409);
}

export function handleApiError(err: unknown) {
  if (err instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
        },
      },
      { status: err.statusCode }
    );
  }

  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Input tidak valid.",
          details: err.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  console.error("Unhandled API Error:", err);
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Terjadi kesalahan pada server.",
      },
    },
    { status: 500 }
  );
}
