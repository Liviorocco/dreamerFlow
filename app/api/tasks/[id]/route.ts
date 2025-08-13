import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";

export const updateTaskSchema = z
  .object({
    title: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional().nullable(),
    completed: z.boolean().optional(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
    category: z
      .enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY", "WISH"])
      .optional(),
    type: z.enum(["TODO", "GOAL", "WISH"]).optional(),
    dueDate: z.string().datetime().optional(),

    dailyStartTime: z.string().datetime().optional(),
    dailyEndTime: z.string().datetime().optional(),
    dateWishCompleted: z.string().datetime().optional(),

    weeklyDays: z.array(z.number().int().min(0).max(6)).optional(),
    monthlyWeeks: z.array(z.number().int().min(1).max(4)).optional(),
    yearlyMonths: z.array(z.number().int().min(1).max(12)).optional(),

    sendNotif: z.boolean().optional(),
    notifDelay: z
      .number()
      .min(0, "Le délai doit être au moins 1")
      .nullable()
      .optional(),
    notifDelayUnit: z.enum(["minutes", "hours"]).optional(),
  })
  .partial()
  .superRefine((data, ctx) => {
    if (
      data.category === "DAILY" &&
      (data.notifDelay === undefined || data.notifDelayUnit === undefined)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "notifDelay et notifDelayUnit sont requis pour la catégorie DAILY",
        path: ["notifDelay"],
      });
    }
  });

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

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return withCors(errorResponse("Non authentifié", 401));
    }

    const taskId = parseInt(params.id);
    if (isNaN(taskId)) return withCors(errorResponse("ID invalide", 400));

    const body = await request.json();
    const updateData = updateTaskSchema.parse(body); // ✅ plus de .partial()

    const existingTask = await prisma.task.findFirst({
      where: { id: taskId, userId: +userPayload.userId },
    });

    if (!existingTask) {
      return withCors(errorResponse("Tâche non trouvée", 404));
    }

    const data: any = {};

    // Copie des champs simples
    for (const key of Object.keys(updateData) as (keyof typeof updateData)[]) {
      if (
        !["dailyStartTime", "dailyEndTime", "dateWishCompleted"].includes(key)
      ) {
        data[key] = updateData[key];
      }
    }

    // Dates spécifiques
    if ("dailyStartTime" in updateData) {
      data.dailyStartTime =
        typeof updateData.dailyStartTime === "string" &&
        updateData.dailyStartTime !== ""
          ? new Date(updateData.dailyStartTime)
          : null;
    }

    if ("dailyEndTime" in updateData) {
      data.dailyEndTime =
        typeof updateData.dailyEndTime === "string" &&
        updateData.dailyEndTime !== ""
          ? new Date(updateData.dailyEndTime)
          : null;
    }

    if ("dateWishCompleted" in updateData) {
      data.dateWishCompleted =
        typeof updateData.dateWishCompleted === "string" &&
        updateData.dateWishCompleted !== ""
          ? new Date(updateData.dateWishCompleted)
          : null;
    }

    const task = await prisma.task.update({
      where: { id: taskId },
      data,
    });

    return withCors(successResponse(task, "Tâche mise à jour avec succès"));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return withCors(errorResponse(error.errors[0].message, 400));
    }

    console.log("Erreur PUT:", error);
    return withCors(errorResponse("Erreur interne du serveur", 500));
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: any } }
) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return withCors(errorResponse("Non authentifié", 401));
    }

    const taskId = parseInt(params.id);
    if (isNaN(taskId)) return withCors(errorResponse("ID invalide", 400));

    const existingTask = await prisma.task.findFirst({
      where: { id: taskId, userId: +userPayload.userId },
    });

    if (!existingTask) {
      return withCors(errorResponse("Tâche non trouvée", 404));
    }

    await prisma.task.delete({ where: { id: +taskId } });

    return withCors(successResponse(null, "Tâche supprimée avec succès"));
  } catch (error) {
    console.error("Erreur DELETE:", error);
    return withCors(errorResponse("Erreur interne du serveur", 500));
  }
}

// Handler OPTIONS pour le préflight CORS
export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }));
}
