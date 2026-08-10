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
    // Available balance is re-validated server-side; the UI is never trusted.
    return TransactionService.withdraw(user.id, id, input.amount, input.note);
  });
}
