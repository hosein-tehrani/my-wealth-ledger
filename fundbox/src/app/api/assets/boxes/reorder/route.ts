import { assertSameOrigin, handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { AssetBoxService } from "@/server/services/asset-box-service";
import { reorderSchema } from "@/server/validation/schemas";

export async function POST(request: Request) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = reorderSchema.parse(await request.json());
    await AssetBoxService.reorder(user.id, input.orderedIds);
    return { reordered: true };
  });
}
