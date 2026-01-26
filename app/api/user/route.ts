import { getUser } from './get'

export async function GET() {
  return getUser()
}