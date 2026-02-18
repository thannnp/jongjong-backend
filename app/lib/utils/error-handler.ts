import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { Prisma } from '@/app/generated/prisma/client';
import { z } from 'zod';

export function handleApiError(error: unknown) {
  // 1. 🔍 Log Error Server Console for Debugging
  console.error('API Error Handler:', error);

  // ==================================================
  // 2. 🛡️ Handle Zod Validation Errors (400 Bad Request)
  // ==================================================
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: 'Validation Error',
        details: z.treeifyError(error),
      },
      { status: 400 },
    );
  }

  // ==================================================
  // 3. 🗄️ Handle Prisma Errors (Database)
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

        return NextResponse.json(
          {
            error: 'Conflict Error',
            message: `Unique constraint failed on the: ${target}`,
            code: errorCode,
          },
          { status: 409 }, // 409 Conflict
        );

      // ------------------------------------------------
      // 🟡 P2025: Record Not Found 
      //  update(), delete(), findUniqueOrThrow()
      // ------------------------------------------------
      case 'P2025':
        return NextResponse.json(
          {
            error: 'Not Found',
            message: 'Record to update or delete does not exist.',
            code: errorCode,
          },
          { status: 404 }, // 404 Not Found
        );

      // ------------------------------------------------
      // 🟡 P2003: Foreign Key Constraint Failed 
      // e.g., Cannot delete User due to existing Orders, or invalid business_id
      // ------------------------------------------------
      case 'P2003':
        const fieldName = meta?.field_name || 'unknown field';
        return NextResponse.json(
          {
            error: 'Foreign Key Violation',
            message: `Operation failed due to related record constraint: ${fieldName}`,
            code: errorCode,
          },
          { status: 409 }, // 409 Conflict 
        );

      // ------------------------------------------------
      // 🟡 P2000: Value too long
      // ------------------------------------------------
      case 'P2000':
        return NextResponse.json(
          {
            error: 'Input too long',
            message: 'The provided value is too long for the column type.',
            code: errorCode,
          },
          { status: 400 },
        );

      // ------------------------------------------------
      // 🟡 P2001: Record does not exist 
      // ------------------------------------------------
      case 'P2001':
        return NextResponse.json(
          {
            error: 'Not Found',
            message:
              'The record searched for in the where condition does not exist.',
            code: errorCode,
          },
          { status: 404 },
        );

      // ------------------------------------------------
      // 🟣 Default Case for Other Prisma Code 
      // ------------------------------------------------
      default:
        return NextResponse.json(
          {
            error: 'Database Error',
            message: 'An unexpected database error occurred.',
            code: errorCode,
          },
          { status: 500 },
        );
    }
  }

  // ==================================================
  // 4. ⚠️ Handle Prisma Validation Errors (wrong code / wrong Type)
  // ==================================================
  if (error instanceof Prisma.PrismaClientValidationError) {
    return NextResponse.json(
      {
        error: 'Database Validation Error',
        message: 'Invalid data format or query structure.',
      },
      { status: 400 },
    );
  }

  // ==================================================
  // 5. 🔌 Handle Connection Errors
  // ==================================================
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return NextResponse.json(
      {
        error: 'Database Connection Error',
        message: 'Could not connect to the database server.',
      },
      { status: 503 }, // 503 Service Unavailable
    );
  }

  // ==================================================
  // 6. Generic / Unknown Errors (500)
  // ==================================================
  return NextResponse.json(
    {
      error: 'Internal Server Error',
      message: 'Something went wrong on the server.',
    },
    { status: 500 },
  );
}
