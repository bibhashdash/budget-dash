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
      <BudgetList initial={budgets} />
    </div>
  );
}
