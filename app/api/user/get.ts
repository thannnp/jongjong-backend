import { NextResponse } from 'next/server';

export async function getUser() {
  const userExists = true;

  if (!userExists) {
    return NextResponse.json(
      {
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND',
      },
      { status: 404 }, 
    );
  }
  const userData = {
    name: 'User Name',
    email: 'hello@example.com',
  };

  return NextResponse.json(userData);
}
