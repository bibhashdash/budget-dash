import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import BudgetList from "@/components/BudgetList";

export default async function BudgetsPage() {
  const session = await auth();

  const budgets = await prisma.expense.findMany({
    where: { userId: session!.user!.id!, recurring: true },
    orderBy: { dueDayOfMonth: "asc" },
  });

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Budgets</h1>
        <p className="text-gray-500 mt-1">Your recurring bills and commitments.</p>
      </div>

      <BudgetList initial={budgets} />
    </div>
  );
}
