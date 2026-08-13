import { handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { PortfolioService } from "@/server/services/portfolio-service";
import { valuationQuerySchema } from "@/server/validation/schemas";

/** Dashboard read model: KPIs + box cards + donut segments. */
export async function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const url = new URL(request.url);
    const { currency } = valuationQuerySchema.parse(Object.fromEntries(url.searchParams));
    return PortfolioService.dashboard(user.id, currency);
  });
}
