import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getReferralTrackerData } from "@/lib/queries/referralTracker";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const location = searchParams.get("location") ?? undefined;
  const provider = searchParams.get("provider") ?? undefined;
  const monthStartParam = searchParams.get("monthStart");
  const monthEndParam = searchParams.get("monthEnd");

  const monthStart = monthStartParam ? new Date(monthStartParam) : undefined;
  const monthEnd = monthEndParam ? new Date(monthEndParam) : undefined;

  try {
    const data = await getReferralTrackerData({
      location,
      provider,
      monthStart,
      monthEnd,
    });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching referral tracker data:", error);
    return NextResponse.json(
      { error: "Failed to fetch referral tracker data" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("clientId" in body) ||
    !("branchId" in body) ||
    !("field" in body) ||
    !("value" in body)
  ) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const { clientId, branchId, field, value } = body as {
    clientId: string;
    branchId: string;
    field: "called" | "gift_card_given";
    value: boolean;
  };

  if (field !== "called" && field !== "gift_card_given") {
    return NextResponse.json({ error: "Invalid field" }, { status: 400 });
  }

  const staffId: number = session.user.staffId;
  const now = new Date();

  try {
    const updateData =
      field === "called"
        ? {
            called: value,
            calledAt: value ? now : null,
            updatedById: staffId,
          }
        : {
            giftCardGiven: value,
            giftCardAt: value ? now : null,
            updatedById: staffId,
          };

    const createData =
      field === "called"
        ? {
            clientId,
            branchId,
            called: value,
            calledAt: value ? now : null,
            giftCardGiven: false,
            giftCardAt: null,
            updatedById: staffId,
          }
        : {
            clientId,
            branchId,
            called: false,
            calledAt: null,
            giftCardGiven: value,
            giftCardAt: value ? now : null,
            updatedById: staffId,
          };

    await prisma.referralAction.upsert({
      where: { branchId_clientId: { branchId, clientId } },
      update: updateData,
      create: createData,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating referral action:", error);
    return NextResponse.json(
      { error: "Failed to update referral action" },
      { status: 500 }
    );
  }
}
