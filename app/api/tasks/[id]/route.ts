import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";

const updateTaskSchema = z.object({
  title: z
    .string()
    .min(1, "Le titre est requis")
    .max(100, "Le titre ne peut pas dépasser 100 caractères")
    .optional(),
  description: z
    .string()
    .max(500, "La description ne peut pas dépasser 500 caractères")
    .optional(),
  completed: z.boolean().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  dueDate: z.string().datetime().optional(),
});

// PUT - Mettre à jour une tâche
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: number } }
) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return errorResponse("Non authentifié", 401);
    }

    const body = await request.json();
    const updateData = updateTaskSchema.parse(body);

    // Vérifier que la tâche appartient à l'utilisateur
    const existingTask = await prisma.task.findFirst({
      where: {
        id: +params.id,
        userId: +userPayload.userId,
      },
    });

    if (!existingTask) {
      return errorResponse("Tâche non trouvée", 404);
    }

    const task = await prisma.task.update({
      where: { id: +params.id },
      data: {
        ...updateData,
        dueDate: updateData.dueDate ? new Date(updateData.dueDate) : undefined,
      },
    });

    return successResponse(task, "Tâche mise à jour avec succès");
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(error.errors[0].message, 400);
    }
    console.error("Erreur lors de la mise à jour de la tâche:", error);
    return errorResponse("Erreur interne du serveur", 500);
  }
}

// DELETE - Supprimer une tâche
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: number } }
) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return errorResponse("Non authentifié", 401);
    }

    // Vérifier que la tâche appartient à l'utilisateur
    const existingTask = await prisma.task.findFirst({
      where: {
        id: +params.id,
        userId: +userPayload.userId,
      },
    });

    if (!existingTask) {
      return errorResponse("Tâche non trouvée", 404);
    }

    await prisma.task.delete({
      where: { id: +params.id },
    });

    return successResponse(null, "Tâche supprimée avec succès");
  } catch (error) {
    console.error("Erreur lors de la suppression de la tâche:", error);
    return errorResponse("Erreur interne du serveur", 500);
  }
}
