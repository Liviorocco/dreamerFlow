import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return errorResponse("Non authentifié", 401);
    }

    const notifId = Number(params.id);
    if (isNaN(notifId)) {
      return errorResponse("ID invalide", 400);
    }

    const existingNotif = await prisma.notification.findFirst({
      where: { id: notifId, userId: +userPayload.userId },
    });

    if (!existingNotif) {
      return errorResponse("Notification non trouvée", 404);
    }

    const notif = await prisma.notification.update({
      where: { id: notifId },
      data: { read: true },
    });

    return successResponse(notif, "Notification marquée comme lue");
  } catch (error) {
    console.error("Erreur PATCH notification:", error);
    return errorResponse("Erreur interne du serveur", 500);
  }
}
