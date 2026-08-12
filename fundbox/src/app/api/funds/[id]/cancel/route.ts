import { assertSameOrigin, handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { FundLifecycleService } from "@/server/services/fund-lifecycle-service";
import { cancelFundSchema } from "@/server/validation/fund-schemas";

type Params = { params: Promise<{ id: string }> };

/** Owner-only, terminal: returns every member's exact invested amount. */
export async function POST(request: Request, { params }: Params) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await params;
    const input = cancelFundSchema.parse(await request.json().catch(() => ({})));
    return FundLifecycleService.cancel(user.id, id, input.note);
  });
}
