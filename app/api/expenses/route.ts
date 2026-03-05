import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const expenseSchema = z.object({
  name: z.string().min(1, "Name is required"),
  amount: z.number().positive("Amount must be greater than 0"),
  dueDayOfMonth: z.number().int().min(1).max(31),
  recurring: z.boolean(),
  category: z.string().optional(),
});

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  const expenses = await prisma.expense.findMany({
    where: { userId: session.user.id },
    orderBy: { dueDayOfMonth: "asc" },
  });

  return Response.json({ data: expenses });
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  const body = await request.json();
  const result = expenseSchema.safeParse(body);

  if (!result.success) {
    return Response.json(
      { error: "Invalid input", issues: result.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { name, amount, dueDayOfMonth, recurring, category } = result.data;

  const expense = await prisma.expense.create({
    data: {
      userId: session.user.id,
      name,
      amount,
      dueDayOfMonth,
      recurring,
      category: category ?? null,
    },
  });

  return Response.json({ data: expense }, { status: 201 });
}
