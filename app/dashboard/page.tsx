import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Frequency } from "@prisma/client";
import Link from "next/link";
import OverviewWidget from "@/components/OverviewWidget";

function getPeriodStart(nextPayDate: Date, frequency: Frequency): Date {
  const d = new Date(nextPayDate);
  if (frequency === "WEEKLY") d.setDate(d.getDate() - 7);
  else if (frequency === "BIWEEKLY") d.setDate(d.getDate() - 14);
  else d.setMonth(d.getMonth() - 1);
  return d;
}

function getDaysUntilPayDay(nextPayDate: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const pay = new Date(nextPayDate);
  pay.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((pay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
}

export default async function DashboardPage() {
  const session = await auth();
  const userId = session!.user!.id!;

  const [income, bankAccounts] = await Promise.all([
    prisma.income.findUnique({ where: { userId } }),
    prisma.bankAccount.findMany({ where: { userId } }),
  ]);

  const hasAccounts = bankAccounts.length > 0;
  const totalBalance = bankAccounts
    .filter((a) => a.includeInSafeToSpend)
    .reduce((sum, a) => sum + a.balance, 0);

  if (!income || !hasAccounts) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold text-gray-900">Overview</h1>
        <p className="text-gray-500 mt-1 mb-6">Finish setting up to see your safe to spend.</p>
        <div className="flex flex-col gap-2">
          {!hasAccounts && (
            <Link
              href="/dashboard/accounts"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors w-fit"
            >
              Add an account →
            </Link>
          )}
          {!income && (
            <Link
              href="/dashboard/income"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors w-fit"
            >
              Set up income →
            </Link>
          )}
        </div>
      </div>
    );
  }

  const periodStart = getPeriodStart(income.nextPayDate, income.frequency);

  const [outgoings, budgets] = await Promise.all([
    prisma.outgoing.findMany({
      where: { userId, date: { gte: periodStart, lte: income.nextPayDate } },
    }),
    prisma.expense.findMany({
      where: { userId, recurring: true },
      orderBy: { dueDayOfMonth: "asc" },
    }),
  ]);

  const totalOutgoings = outgoings.reduce((sum, o) => sum + o.amount, 0);
  const daysUntilPayDay = getDaysUntilPayDay(income.nextPayDate);

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Overview</h1>
        <p className="text-gray-500 mt-1">
          Welcome back, {session?.user?.name?.split(" ")[0]}.
        </p>
      </div>

      <OverviewWidget
        totalBalance={totalBalance}
        totalOutgoings={totalOutgoings}
        nextPayDate={income.nextPayDate.toISOString()}
        daysUntilPayDay={daysUntilPayDay}
        budgets={budgets.map((b) => ({
          id: b.id,
          name: b.name,
          amount: b.amount,
          dueDayOfMonth: b.dueDayOfMonth,
          category: b.category,
        }))}
      />
    </div>
  );
}
