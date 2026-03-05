import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const bankAccountSchema = z.object({
  name: z.string().min(1, "Name is required"),
  balance: z.number(),
  includeInSafeToSpend: z.boolean(),
});

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  const accounts = await prisma.bankAccount.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "asc" },
  });

  return Response.json({ data: accounts });
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  const body = await request.json();
  const result = bankAccountSchema.safeParse(body);

  if (!result.success) {
    return Response.json(
      { error: "Invalid input", issues: result.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const account = await prisma.bankAccount.create({
    data: { userId: session.user.id, ...result.data },
  });

  return Response.json({ data: account }, { status: 201 });
}
