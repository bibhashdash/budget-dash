import { auth } from "@/auth";

export default async function DashboardPage() {
  const session = await auth();

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900">Overview</h1>
      <p className="text-gray-500 mt-1">Welcome back, {session?.user?.name?.split(" ")[0]}.</p>
    </div>
  );
}
