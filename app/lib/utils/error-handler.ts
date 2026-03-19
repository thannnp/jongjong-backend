import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { Prisma } from '@/app/generated/prisma/client';
import { z } from 'zod';

// ==================================================
// 📦 Standard Error Response Format
// ==================================================
/*
  ทุก error response จะมี format เดียวกัน:
  {
    success: false,
    error:   "MACHINE_READABLE_CODE",
    message: "Human readable message",
    details: { ... } | null
  }
*/

interface ErrorResponseBody {
  success: false;
  error: string;
  message: string;
  details: unknown | null;
}

// ==================================================
// 🏗️ Helper: สร้าง Error Response ที่ format เดียวกัน
// ==================================================
export function createErrorResponse(
  status: number,
  error: string,
  message: string,
  details: unknown = null,
) {
  const body: ErrorResponseBody = {
    success: false,
    error,
    message,
    details,
  };
  return NextResponse.json(body, { status });
}

// ==================================================
// 🚨 Custom ApiError: ใช้ throw ใน route handlers
// ==================================================
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public error: string,
    message: string,
    public details: unknown = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ==================================================
// 🛡️ Main Error Handler
// ==================================================
export function handleApiError(error: unknown) {
  // 1. 🔍 Log Error Server Console for Debugging
  console.error('API Error Handler:', error);

  // ==================================================
  // 2. � Handle Custom ApiError
  // ==================================================
  if (error instanceof ApiError) {
    return createErrorResponse(
      error.statusCode,
      error.error,
      error.message,
      error.details,
    );
  }

  // ==================================================
  // 3. �🛡️ Handle Zod Validation Errors (400 Bad Request)
  // ==================================================
  if (error instanceof ZodError) {
    return createErrorResponse(
      400,
      'VALIDATION_ERROR',
      'Request validation failed.',
      z.treeifyError(error),
    );
  }

  // ==================================================
  // 4. 🗄️ Handle Prisma Errors (Database)
  // ==================================================
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const errorCode = error.code;
    const meta = error.meta as Record<string, unknown> | undefined;

    switch (errorCode) {
      // ------------------------------------------------
      // 🟡 P2002: Unique Constraint Violation (Duplicate data)
      // e.g., Duplicate email, slug
      // ------------------------------------------------
      case 'P2002':
        const target = Array.isArray(meta?.target)
          ? meta?.target.join(', ')
          : meta?.target || 'field';

        return createErrorResponse(
          409,
          'CONFLICT',
          `Unique constraint failed on the: ${target}`,
          { prismaCode: errorCode },
        );

      // ------------------------------------------------
      // 🟡 P2025: Record Not Found 
      //  update(), delete(), findUniqueOrThrow()
      // ------------------------------------------------
      case 'P2025':
        return createErrorResponse(
          404,
          'NOT_FOUND',
          'Record to update or delete does not exist.',
          { prismaCode: errorCode },
        );

      // ------------------------------------------------
      // 🟡 P2003: Foreign Key Constraint Failed 
      // e.g., Cannot delete User due to existing Orders, or invalid business_id
      // ------------------------------------------------
      case 'P2003':
        const fieldName = meta?.field_name || 'unknown field';
        return createErrorResponse(
          409,
          'FOREIGN_KEY_VIOLATION',
          `Operation failed due to related record constraint: ${fieldName}`,
          { prismaCode: errorCode },
        );

      // ------------------------------------------------
      // 🟡 P2000: Value too long
      // ------------------------------------------------
      case 'P2000':
        return createErrorResponse(
          400,
          'INPUT_TOO_LONG',
          'The provided value is too long for the column type.',
          { prismaCode: errorCode },
        );

      // ------------------------------------------------
      // 🟡 P2001: Record does not exist 
      // ------------------------------------------------
      case 'P2001':
        return createErrorResponse(
          404,
          'NOT_FOUND',
          'The record searched for in the where condition does not exist.',
          { prismaCode: errorCode },
        );

      // ------------------------------------------------
      // 🟣 Default Case for Other Prisma Code 
      // ------------------------------------------------
      default:
        return createErrorResponse(
          500,
          'DATABASE_ERROR',
          'An unexpected database error occurred.',
          { prismaCode: errorCode },
        );
    }
  }

  // ==================================================
  // 5. ⚠️ Handle Prisma Validation Errors (wrong code / wrong Type)
  // ==================================================
  if (error instanceof Prisma.PrismaClientValidationError) {
    return createErrorResponse(
      400,
      'DATABASE_VALIDATION_ERROR',
      'Invalid data format or query structure.',
    );
  }

  // ==================================================
  // 6. 🔌 Handle Connection Errors
  // ==================================================
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return createErrorResponse(
      503,
      'DATABASE_CONNECTION_ERROR',
      'Could not connect to the database server.',
    );
  }

  // ==================================================
  // 7. Generic / Unknown Errors (500)
  // ==================================================
  return createErrorResponse(
    500,
    'INTERNAL_SERVER_ERROR',
    'Something went wrong on the server.',
  );
}
