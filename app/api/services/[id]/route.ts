import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { UnauthorizedError } from "@/lib/errors";
import { apiErrorResponse } from "@/lib/errors/http";
import { ServiceSchema } from "@/lib/validation/master_data";
import { ServiceItemService } from "@/server/services/ServiceItemService";

const editFields = ServiceSchema.pick({
  code: true, name: true, costPrice: true, sellingPrice: true,
}).partial().strict();

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentSessionUser();
    if (!user) throw new UnauthorizedError();
    const input = editFields.parse(await request.json());
    return NextResponse.json(await ServiceItemService.update(user, params.id, input));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
