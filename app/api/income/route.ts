import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const incomeSchema = z.object({
  amount: z.number().positive("Amount must be greater than 0"),
  frequency: z.enum(["WEEKLY", "BIWEEKLY", "MONTHLY"]),
  nextPayDate: z.string().date("Invalid date format"),
});

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  const income = await prisma.income.findUnique({
    where: { userId: session.user.id },
  });

  return Response.json({ data: income });
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  const body = await request.json();
  const result = incomeSchema.safeParse(body);

  if (!result.success) {
    return Response.json(
      { error: "Invalid input", issues: result.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { amount, frequency, nextPayDate } = result.data;

  const income = await prisma.income.upsert({
    where: { userId: session.user.id },
    update: { amount, frequency, nextPayDate: new Date(nextPayDate) },
    create: { userId: session.user.id, amount, frequency, nextPayDate: new Date(nextPayDate) },
  });

  return Response.json({ data: income }, { status: 201 });
}
