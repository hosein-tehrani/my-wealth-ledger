import { handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { PriceService } from "@/server/services/price-service";

type Params = { params: Promise<{ assetCode: string }> };

export async function GET(_request: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { assetCode } = await params;
    return PriceService.getPrice(assetCode.toUpperCase());
  });
}
