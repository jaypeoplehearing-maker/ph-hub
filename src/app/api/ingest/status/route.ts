import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(): Promise<NextResponse> {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const latestRun = await prisma.ingestRun.findFirst({
    orderBy: { startedAt: "desc" },
    select: {
      id: true,
      startedAt: true,
      completedAt: true,
      status: true,
      s3Key: true,
      dataThrough: true,
      rowCounts: true,
      errorMessage: true,
      triggeredBy: true,
    },
  });

  if (!latestRun) {
    return NextResponse.json({ run: null }, { status: 200 });
  }

  return NextResponse.json({ run: latestRun }, { status: 200 });
}
