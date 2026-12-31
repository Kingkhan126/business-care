import { apiErrorResponse } from "@/lib/errors/http";
import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { InvoiceService } from "@/server/services/InvoiceService";
import { InvoiceEditSchema, InvoiceNotesSchema } from "@/lib/validation/transactions";
import { UnauthorizedError } from "@/lib/errors";

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentSessionUser();
    if (!user) throw new UnauthorizedError();

    const invoice = await InvoiceService.getById(user, params.id);
    return NextResponse.json(invoice);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentSessionUser();
    if (!user) throw new UnauthorizedError();
    const input = InvoiceEditSchema.or(InvoiceNotesSchema).parse(await request.json());
    return NextResponse.json(await InvoiceService.update(user, params.id, input));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
