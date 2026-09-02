import { handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { FundService } from "@/server/services/fund-service";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const displayAssetCode = new URL(request.url).searchParams.get("currency")?.toUpperCase() || "IRR";
    return FundService.detail(user.id, id, displayAssetCode);
  });
}
