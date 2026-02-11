// lib/utils/api-handler.ts
import { NextResponse } from 'next/server';
import { ZodError, z } from 'zod';
import { Prisma } from '@/app/generated/prisma/client';

export function handleApiError(error: unknown) {
  console.error('API Error:', error); // Log error for debugging

  // 1.  Error from Zod (Validation Failed)
  if (error instanceof ZodError) {
    const flattened = z.flattenError(error);

    return NextResponse.json(
      {
        error: 'Validation Error',
        details: flattened, // Provide detailed field errors
      },
      { status: 400 },
    );
  }

  // 2. Error from Prisma Client
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // P2002: Unique Constraint Violation (Duplicate Entry)
    if (error.code === 'P2002') {
      const target = (error.meta?.target as string[]) || 'field';
      return NextResponse.json(
        { error: `Duplicate entry on: ${target}` },
        { status: 409 },
      );
    }

    // P2025: Record Not Found (not found during update/delete)
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }
  }

  // 3. Error Other (Internal Server Error)
  return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
}
