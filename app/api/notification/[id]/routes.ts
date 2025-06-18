import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// PATCH /api/notifications/[id]/read
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const notifId = Number(params.id);
  if (!notifId)
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const notif = await prisma.notification.update({
    where: { id: notifId },
    data: { read: true },
  });

  return NextResponse.json(notif);
}
