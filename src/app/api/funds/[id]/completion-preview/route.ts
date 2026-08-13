import { handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { FundLifecycleService } from "@/server/services/fund-lifecycle-service";

type Params = { params: Promise<{ id: string }> };

/**
 * Preview for the completion screen. Read-only: shows per box the total, each
 * member's share, and the proportional split for the requested consumption.
 * Consumption is passed as repeated `consumed[<fundBoxId>]=<amount>` params.
 */
export async function GET(request: Request, { params }: Params) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const url = new URL(request.url);
    const consumed: Record<string, string> = {};
    for (const [key, value] of url.searchParams.entries()) {
      const match = /^consumed\[(.+)\]$/.exec(key);
      if (match?.[1]) consumed[match[1]] = value;
    }
    return FundLifecycleService.completionPreview(user.id, id, consumed);
  });
}
