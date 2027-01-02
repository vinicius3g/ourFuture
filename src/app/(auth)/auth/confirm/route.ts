import { confirmEmail, showConfirmation } from "@/lib/auth/confirm";

export function GET(request: Request) {
  return showConfirmation(request);
}

export async function POST(request: Request) {
  return confirmEmail(request);
}
