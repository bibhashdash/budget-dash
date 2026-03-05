import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import BankAccountList from "@/components/BankAccountList";

export default async function AccountsPage() {
  const session = await auth();

  const accounts = await prisma.bankAccount.findMany({
    where: { userId: session!.user!.id! },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Accounts</h1>
        <p className="text-gray-500 mt-1">
          Add your bank accounts and choose which ones count towards your safe to spend.
        </p>
      </div>

      <BankAccountList initial={accounts} />
    </div>
  );
}
