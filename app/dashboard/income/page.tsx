import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import IncomeForm from "@/components/IncomeForm";

export default async function IncomePage() {
  const session = await auth();

  const income = await prisma.income.findUnique({
    where: { userId: session!.user!.id! },
  });

  const initial = income
    ? {
        amount: income.amount,
        frequency: income.frequency,
        nextPayDate: income.nextPayDate.toISOString().split("T")[0],
      }
    : undefined;

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Income</h1>
        <p className="text-gray-500 mt-1">
          {income ? "Update your income details." : "Set up your income to get started."}
        </p>
      </div>

      <IncomeForm initial={initial} />
    </div>
  );
}
