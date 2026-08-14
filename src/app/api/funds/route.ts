import { assertSameOrigin, handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { FundService } from "@/server/services/fund-service";
import { createFundSchema } from "@/server/validation/fund-schemas";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    return FundService.list(user.id);
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = createFundSchema.parse(await request.json());
    return FundService.create(user.id, {
      name: input.name,
      description: input.description || undefined,
      color: input.color,
      targetAmount: input.targetAmount || undefined,
      targetAssetCode: input.targetAssetCode || undefined,
    });
  });
}
