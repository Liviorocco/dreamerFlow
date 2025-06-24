import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";

// Fonction utilitaire pour ajouter les headers CORS
function withCors(response: NextResponse) {
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,DELETE,OPTIONS"
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  response.headers.set("Access-Control-Allow-Credentials", "true");
  return response;
}

export async function GET(request: NextRequest) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return withCors(errorResponse("Non authentifié", 401));
    }

    const { searchParams } = new URL(request.url);
    const onlyUnread = searchParams.get("unread");

    const whereClause: any = {
      userId: Number(userPayload.userId),
    };

    if (onlyUnread === "true") {
      whereClause.read = false;
    }

    const notifications = await prisma.notification.findMany({
      where: whereClause,
      orderBy: {
        createdAt: "desc",
      },
      take: 20,
    });

    const unreadCount = await prisma.notification.count({
      where: {
        userId: +userPayload.userId,
        read: false,
      },
    });

    return withCors(
      successResponse({
        notifications,
        unreadCount,
      })
    );
  } catch (error) {
    console.error("Erreur lors de la récupération des notifications:", error);
    return withCors(errorResponse("Erreur interne du serveur", 500));
  }
}

// Handler OPTIONS pour le préflight CORS
export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }));
}
