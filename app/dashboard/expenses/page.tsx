import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import ExpenseList from "@/components/ExpenseList";

export default async function ExpensesPage() {
  const session = await auth();

  const expenses = await prisma.expense.findMany({
    where: { userId: session!.user!.id! },
    orderBy: { dueDayOfMonth: "asc" },
  });

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Expenses</h1>
        <p className="text-gray-500 mt-1">
          Add your recurring bills and one-off costs before your next pay day.
        </p>
      </div>

      <ExpenseList initial={expenses} />
    </div>
  );
}
