import { assertSameOrigin, handle } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { AssetBoxService } from "@/server/services/asset-box-service";
import { updateBoxSchema } from "@/server/validation/schemas";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await params;
    const input = updateBoxSchema.parse(await request.json());
    return AssetBoxService.updateMeta(user.id, id, input);
  });
}

export async function DELETE(request: Request, { params }: Params) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await params;
    await AssetBoxService.remove(user.id, id);
    return { deleted: true };
  });
}
