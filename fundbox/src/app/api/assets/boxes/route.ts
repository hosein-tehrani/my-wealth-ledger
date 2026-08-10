import { assertSameOrigin, handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { AssetBoxService } from "@/server/services/asset-box-service";
import { createBoxSchema } from "@/server/validation/schemas";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    return AssetBoxService.list(user.id);
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = createBoxSchema.parse(await request.json());
    return AssetBoxService.create(user.id, input);
  });
}
