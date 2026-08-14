import { assertSameOrigin, handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { FundService } from "@/server/services/fund-service";
import { fundAmountSchema } from "@/server/validation/fund-schemas";

type Params = { params: Promise<{ id: string }> };

/** Personal box -> fund box (allocation rises, totalOwned untouched). */
export async function POST(request: Request, { params }: Params) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await params;
    const input = fundAmountSchema.parse(await request.json());
    return FundService.contribute(
      user.id,
      id,
      { fundBoxId: input.fundBoxId, assetCode: input.assetCode },
      input.amount,
    );
  });
}
