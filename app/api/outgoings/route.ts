import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const outgoingSchema = z.object({
  name: z.string().min(1, "Name is required"),
  amount: z.number().positive("Amount must be greater than 0"),
  date: z.string().date("Invalid date format"),
  budgetId: z.string().optional(),
});

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  // Scope to current pay period
  const income = await prisma.income.findUnique({
    where: { userId: session.user.id },
  });

  if (!income) {
    return Response.json({ data: [] });
  }

  const periodStart = getPeriodStart(income.nextPayDate, income.frequency);

  const outgoings = await prisma.outgoing.findMany({
    where: {
      userId: session.user.id,
      date: { gte: periodStart, lte: income.nextPayDate },
    },
    include: { budget: { select: { id: true, name: true } } },
    orderBy: { date: "asc" },
  });

  return Response.json({ data: outgoings });
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  const body = await request.json();
  const result = outgoingSchema.safeParse(body);

  if (!result.success) {
    return Response.json(
      { error: "Invalid input", issues: result.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { name, amount, date, budgetId } = result.data;

  // If linking to a budget, verify ownership
  if (budgetId) {
    const budget = await prisma.expense.findUnique({ where: { id: budgetId } });
    if (!budget || budget.userId !== session.user.id) {
      return Response.json({ error: "Budget not found" }, { status: 404 });
    }
  }

  const outgoing = await prisma.outgoing.create({
    data: {
      userId: session.user.id,
      name,
      amount,
      date: new Date(date),
      budgetId: budgetId ?? null,
    },
    include: { budget: { select: { id: true, name: true } } },
  });

  return Response.json({ data: outgoing }, { status: 201 });
}

function getPeriodStart(nextPayDate: Date, frequency: string): Date {
  const d = new Date(nextPayDate);
  if (frequency === "WEEKLY") d.setDate(d.getDate() - 7);
  else if (frequency === "BIWEEKLY") d.setDate(d.getDate() - 14);
  else d.setMonth(d.getMonth() - 1);
  return d;
}
