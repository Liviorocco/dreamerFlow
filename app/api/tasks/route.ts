import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";

const createTaskSchema = z.object({
  title: z
    .string()
    .min(1, "Le titre est requis")
    .max(100, "Le titre ne peut pas dépasser 100 caractères"),
  description: z
    .string()
    .max(500, "La description ne peut pas dépasser 500 caractères")
    .optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  category: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY", "WISH"]),
  dueDate: z.string().datetime().optional(),
});

// GET - Récupérer toutes les tâches de l'utilisateur
export async function GET(request: NextRequest) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return errorResponse("Non authentifié", 401);
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");

    const whereClause: any = {
      userId: userPayload.userId,
    };

    if (
      category &&
      ["DAILY", "WEEKLY", "MONTHLY", "YEARLY", "WISH"].includes(category)
    ) {
      whereClause.category = category;
    }

    const tasks = await prisma.task.findMany({
      where: whereClause,
      orderBy: {
        createdAt: "desc",
      },
    });

    return successResponse(tasks);
  } catch (error) {
    console.error("Erreur lors de la récupération des tâches:", error);
    return errorResponse("Erreur interne du serveur", 500);
  }
}

// POST - Créer une nouvelle tâche
export async function POST(request: NextRequest) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return errorResponse("Non authentifié", 401);
    }

    const body = await request.json();
    const { title, description, priority, category, dueDate } =
      createTaskSchema.parse(body);

    const task = await prisma.task.create({
      data: {
        title,
        description,
        priority,
        category,
        dueDate: dueDate ? new Date(dueDate) : null,
        userId: userPayload.userId,
      },
    });

    return successResponse(task, "Tâche créée avec succès");
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(error.errors[0].message, 400);
    }
    console.error("Erreur lors de la création de la tâche:", error);
    return errorResponse("Erreur interne du serveur", 500);
  }
}
