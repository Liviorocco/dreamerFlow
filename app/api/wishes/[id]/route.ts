import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";

// Helper CORS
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
    const taskId = parseInt(params.id);
    if (isNaN(taskId)) {
      return withCors(errorResponse("ID invalide", 400));
    }

    const body = await request.json();
    const { vote } = body;

    if (!["positive", "negative"].includes(vote)) {
      return withCors(errorResponse("Vote invalide", 400));
    }

    const task = await prisma.task.findUnique({ where: { id: taskId } });

    if (!task || task.category !== "WISH" || !task.completed) {
      return withCors(errorResponse("Souhait introuvable ou non valide", 404));
    }

    const updateData =
      vote === "positive"
        ? { positiveVotes: (task.positiveVotes || 0) + 1 }
        : { negativeVotes: (task.negativeVotes || 0) + 1 };

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: updateData,
      select: {
        id: true,
        title: true,
        description: true,
        positiveVotes: true,
        negativeVotes: true,
        dateWishCompleted: true,
      },
    });

    return withCors(
      successResponse(updatedTask, "Vote enregistré avec succès")
    );
  } catch (error) {
    console.error("Erreur vote wish:", error);
    return withCors(errorResponse("Erreur interne du serveur", 500));
  }
}
