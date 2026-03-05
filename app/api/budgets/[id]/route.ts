import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const budgetSchema = z.object({
  name: z.string().min(1, "Name is required"),
  amount: z.number().positive("Amount must be greater than 0"),
  dueDayOfMonth: z.number().int().min(1).max(31),
  category: z.string().optional(),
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
  const existing = await prisma.expense.findUnique({ where: { id } });

  if (!existing || existing.userId !== session.user.id || !existing.recurring) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const body = await request.json();
  const result = budgetSchema.safeParse(body);

  if (!result.success) {
    return Response.json(
      { error: "Invalid input", issues: result.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { name, amount, dueDayOfMonth, category } = result.data;

  const budget = await prisma.expense.update({
    where: { id },
    data: { name, amount, dueDayOfMonth, category: category ?? null },
  });

  return Response.json({ data: budget });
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
  const existing = await prisma.expense.findUnique({ where: { id } });

  if (!existing || existing.userId !== session.user.id || !existing.recurring) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.expense.delete({ where: { id } });

  return new Response(null, { status: 204 });
}
