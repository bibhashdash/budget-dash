import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const bankAccountSchema = z.object({
  name: z.string().min(1, "Name is required"),
  balance: z.number(),
  includeInSafeToSpend: z.boolean(),
});

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.bankAccount.findUnique({ where: { id } });

  if (!existing || existing.userId !== session.user.id) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const body = await request.json();
  const result = bankAccountSchema.safeParse(body);

  if (!result.success) {
    return Response.json(
      { error: "Invalid input", issues: result.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const account = await prisma.bankAccount.update({
    where: { id },
    data: result.data,
  });

  return Response.json({ data: account });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.bankAccount.findUnique({ where: { id } });

  if (!existing || existing.userId !== session.user.id) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.bankAccount.delete({ where: { id } });

  return new Response(null, { status: 204 });
}
