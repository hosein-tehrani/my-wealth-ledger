import { assertSameOrigin, handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { FundLifecycleService } from "@/server/services/fund-lifecycle-service";
import { completeFundSchema } from "@/server/validation/fund-schemas";

type Params = { params: Promise<{ id: string }> };

/** Owner-only, terminal: consumption + remainder distribution, one transaction. */
export async function POST(request: Request, { params }: Params) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await params;
    const input = completeFundSchema.parse(await request.json());
    return FundLifecycleService.complete(user.id, id, input);
  });
}
