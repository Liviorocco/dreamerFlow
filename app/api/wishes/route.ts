import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";

// CORS helper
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
    const now = new Date();

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
      999
    );

    // Récupération des souhaits réalisés ce mois
    const wishes = await prisma.task.findMany({
      where: {
        category: "WISH",
        completed: true,
        dateWishCompleted: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      select: {
        id: true,
        title: true,
        description: true,
        positiveVotes: true,
        negativeVotes: true,
        dateWishCompleted: true,
      },
    });

    // Ajout de totalVote à chaque élément
    const wishesWithTotalVotes = wishes.map((wish) => ({
      ...wish,
      totalVote: (wish.positiveVotes || 0) - (wish.negativeVotes || 0),
    }));

    // Tri des souhaits par totalVote décroissant
    wishesWithTotalVotes.sort((a, b) => b.totalVote - a.totalVote);

    return withCors(successResponse(wishesWithTotalVotes));
  } catch (error) {
    console.error("Erreur lors de la récupération des souhaits:", error);
    return withCors(errorResponse("Erreur serveur", 500));
  }
}

export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }));
}
