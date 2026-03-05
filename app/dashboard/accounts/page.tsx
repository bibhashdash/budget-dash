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
      <BankAccountList initial={accounts} />
    </div>
  );
}
