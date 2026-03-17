import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { Prisma } from "@prisma/client";

type BlueprintUserRow = {
  id: unknown;
  firstname: unknown;
  lastname: unknown;
};

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rows = await prisma.$queryRaw<BlueprintUserRow[]>(
      Prisma.sql`
        SELECT DISTINCT id, firstname, lastname
        FROM blueprint_users
        WHERE active = true
        ORDER BY lastname, firstname
      `
    );

    const providers = rows.map((r) => ({
      id: String(r.id),
      name: `${String(r.firstname ?? "")} ${String(r.lastname ?? "")}`.trim(),
    }));

    return NextResponse.json(providers);
  } catch (error) {
    console.error("Error fetching providers:", error);
    return NextResponse.json(
      { error: "Failed to fetch providers" },
      { status: 500 }
    );
  }
}
