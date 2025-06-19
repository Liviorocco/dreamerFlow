import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth"; // adapte selon ton projet
import { successResponse, errorResponse } from "@/lib/api-response"; // adapte selon ton projet

export async function GET(request: NextRequest) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return errorResponse("Non authentifié", 401);
    }

    const { searchParams } = new URL(request.url);
    const onlyUnread = searchParams.get("unread");

    const whereClause: any = {
      userId: Number(userPayload.userId),
    };

    if (onlyUnread === "true") {
      whereClause.read = false;
    }

    // Récupère les notifications
    const notifications = await prisma.notification.findMany({
      where: whereClause,
      orderBy: {
        createdAt: "desc",
      },
      take: 20,
    });

    // Récupère le nombre de notifications non lues
    const unreadCount = await prisma.notification.count({
      where: {
        userId: +userPayload.userId,
        read: false,
      },
    });

    return successResponse({
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des notifications:", error);
    return errorResponse("Erreur interne du serveur", 500);
  }
}
