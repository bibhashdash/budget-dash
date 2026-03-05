import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Frequency } from "@prisma/client";
import OutgoingList from "@/components/OutgoingList";

function getPeriodStart(nextPayDate: Date, frequency: Frequency): Date {
  const d = new Date(nextPayDate);
  if (frequency === "WEEKLY") d.setDate(d.getDate() - 7);
  else if (frequency === "BIWEEKLY") d.setDate(d.getDate() - 14);
  else d.setMonth(d.getMonth() - 1);
  return d;
}

export default async function OutgoingsPage() {
  const session = await auth();

  const [income, budgets] = await Promise.all([
    prisma.income.findUnique({ where: { userId: session!.user!.id! } }),
    prisma.expense.findMany({
      where: { userId: session!.user!.id!, recurring: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const periodStart = income ? getPeriodStart(income.nextPayDate, income.frequency) : new Date();
  const periodEnd = income ? income.nextPayDate : new Date();

  const outgoings = income
    ? await prisma.outgoing.findMany({
        where: {
          userId: session!.user!.id!,
          date: { gte: periodStart, lte: periodEnd },
        },
        include: { budget: { select: { id: true, name: true } } },
        orderBy: { date: "asc" },
      })
    : [];

  const serialisedOutgoings = outgoings.map((o) => ({
    ...o,
    date: o.date.toISOString(),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  }));

  const serialisedBudgets = budgets.map((b) => ({
    id: b.id,
    name: b.name,
    amount: b.amount,
  }));

  return (
    <div className="max-w-2xl">
      {!income && (
        <>
          <div className="mb-8">
            <h1 className="text-2xl font-semibold text-gray-900">Outgoings</h1>
            <p className="text-gray-500 mt-1">
              Log what&apos;s coming out this pay period — from your budgets or one-off spends.
            </p>
          </div>
          <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
            Set up your income first so we can scope outgoings to your pay period.
          </p>
        </>
      )}

      {income && (
        <OutgoingList
          initial={serialisedOutgoings}
          budgets={serialisedBudgets}
          periodStart={periodStart.toISOString()}
          periodEnd={periodEnd.toISOString()}
        />
      )}
    </div>
  );
}
