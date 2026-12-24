import { confirmEmail, showConfirmation } from "@/lib/auth/confirm";

export async function GET(request: Request, context: RouteContext<"/auth/confirm/[invitationId]">) {
  const { invitationId } = await context.params;
  return showConfirmation(request, invitationId);
}

export async function POST(request: Request, context: RouteContext<"/auth/confirm/[invitationId]">) {
  const { invitationId } = await context.params;
  return confirmEmail(request, invitationId);
}
