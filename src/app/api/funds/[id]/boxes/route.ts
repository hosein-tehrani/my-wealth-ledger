import { assertSameOrigin, handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { FundService } from "@/server/services/fund-service";
import { addFundBoxSchema } from "@/server/validation/fund-schemas";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await params;
    const input = addFundBoxSchema.parse(await request.json());
    return FundService.addBox(user.id, id, input);
  });
}
