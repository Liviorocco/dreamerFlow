import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";

// Schéma avec `dayName` optionnel
const taskInputSchema = z.object({
  title: z.string().min(1, "Le titre est requis").max(100),
  description: z.string().max(500).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  category: z.literal("DAILY"),
  type: z.enum(["TODO", "GOAL", "WISH"]).default("TODO"),
  dailyStartTime: z.union([z.string().datetime(), z.null()]).optional(),
  dailyEndTime: z.union([z.string().datetime(), z.null()]).optional(),
  sendNotif: z.boolean().default(false),
  dayName: z.string().optional(), // 👈 optionnel ici
  notifDelay: z
    .number()
    .min(0, "Le délai doit être au moins 1")
    .nullable()
    .optional(),
  notifDelayUnit: z.enum(["minutes", "hours"]).optional(),
});

const batchSchema = z.array(taskInputSchema);

function withCors(response: NextResponse) {
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  return response;
}

export async function POST(request: NextRequest) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return withCors(errorResponse("Non authentifié", 401));
    }

    const body = await request.json();
    const tasksInput = batchSchema.parse(body);

    const userId = Number(userPayload.userId);

    const data = tasksInput.map((task) => ({
      title: task.title,
      description: task.description,
      priority: task.priority,
      category: "DAILY" as const,
      sendNotif: task.sendNotif,
      userId,
      ...(task.dayName ? { dayName: task.dayName } : {}),
      ...(task.dailyStartTime
        ? { dailyStartTime: new Date(task.dailyStartTime) }
        : {}),
      ...(task.dailyEndTime
        ? { dailyEndTime: new Date(task.dailyEndTime) }
        : {}),
      ...(task.notifDelay ? { notifDelay: task.notifDelay } : {}),
      ...(task.notifDelayUnit ? { notifDelayUnit: task.notifDelayUnit } : {}),
    }));

    const created = await prisma.task.createMany({ data });

    return withCors(successResponse(created, "Tâches créées avec succès"));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return withCors(errorResponse(error.errors[0].message, 400));
    }
    console.error("Erreur batch création de tâches:", error);
    return withCors(errorResponse("Erreur interne", 500));
  }
}

export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }));
}
