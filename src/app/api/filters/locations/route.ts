import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { Prisma } from "@prisma/client";

type LocationRow = {
  id: unknown;
  trip_name: unknown;
};

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rows = await prisma.$queryRaw<LocationRow[]>(
      Prisma.sql`
        SELECT DISTINCT id, trip_name
        FROM locations
        WHERE trip_name IS NOT NULL
        ORDER BY trip_name
      `
    );

    const locations = rows.map((r) => ({
      id: String(r.trip_name),
      name: String(r.trip_name),
    }));

    return NextResponse.json(locations);
  } catch (error) {
    console.error("Error fetching locations:", error);
    return NextResponse.json(
      { error: "Failed to fetch locations" },
      { status: 500 }
    );
  }
}
