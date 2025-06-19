import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";

// Fonction utilitaire pour ajouter les headers CORS
function withCors(response: NextResponse) {
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,PATCH,DELETE,OPTIONS"
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  response.headers.set("Access-Control-Allow-Credentials", "true");
  return response;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return withCors(errorResponse("Non authentifié", 401));
    }

    const notifId = Number(params.id);
    if (isNaN(notifId)) {
      return withCors(errorResponse("ID invalide", 400));
    }

    const existingNotif = await prisma.notification.findFirst({
      where: { id: notifId, userId: +userPayload.userId },
    });

    if (!existingNotif) {
      return withCors(errorResponse("Notification non trouvée", 404));
    }

    const notif = await prisma.notification.update({
      where: { id: notifId },
      data: { read: true },
    });

    return withCors(successResponse(notif, "Notification marquée comme lue"));
  } catch (error) {
    console.error("Erreur PATCH notification:", error);
    return withCors(errorResponse("Erreur interne du serveur", 500));
  }
}

// Handler OPTIONS pour le préflight CORS
export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }));
}
