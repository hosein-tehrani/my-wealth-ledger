import { assertSameOrigin, handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { TransactionService } from "@/server/services/transaction-service";
import { amountSchema } from "@/server/validation/schemas";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await params;
    const input = amountSchema.parse(await request.json());
    return TransactionService.deposit(user.id, id, input.amount, input.note);
  });
}
