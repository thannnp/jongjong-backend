import { NextRequest, NextResponse } from 'next/server';
import { handleApiError } from '@/app/lib/utils/error-handler';
import {
  createMerchantWithExistingUser,
  createMerchantWithNewUser,
} from '@/app/api/backoffice/merchants/create-merchant';
import {
  createMerchantExistingUserSchema,
  createMerchantNewUserSchema,
} from '@/app/lib/validators/platform-merchant';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    console.log('Received Request Body:', body);

    // =================================================
    // CASE 1: Existing User (Body have userId)
    // =================================================
    if (body.userId) {
      // Validate zod schema for Existing User
      const data = createMerchantExistingUserSchema.parse(body);

      const result = await createMerchantWithExistingUser(data);
      return NextResponse.json(result, { status: 201 });
    }

    // =================================================
    // CASE 2: New User
    // =================================================
    // Validate zod schema for New User

    const data = createMerchantNewUserSchema.parse(body);

    const result = await createMerchantWithNewUser(data);
    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    // Handle Known Errors
    if (error instanceof Error && error.message === 'USER_ALREADY_EXISTS') {
      return NextResponse.json(
         {
          error: 'User Already Exists',
          message: 'A (email or phone) is already associated with an existing user.',
          code: 409,
        },
        { status: 409 },
      );
    }
    if (error instanceof Error && error.message === 'USER_NOT_FOUND') {
      return NextResponse.json(
        {
          error: 'User Not Found',
          message: 'The specified user does not exist.',
          code: 404,
        },
        { status: 404 },
      );
    }

    return handleApiError(error);
  }
}
