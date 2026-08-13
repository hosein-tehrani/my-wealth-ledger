import { handle } from "@/server/http";
import { getCurrentUser } from "@/server/auth/session";

export async function GET() {
  return handle(async () => {
    const user = await getCurrentUser();
    return { user };
  });
}
