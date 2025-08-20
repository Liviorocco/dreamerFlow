import { NextRequest, NextResponse } from "next/server";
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
  type: z.enum(["TODO", "GOAL", "WISH"]).default("TODO"),
  dueDate: z.string().datetime().optional(),
  sendNotif: z.boolean().default(false),

  dailyStartTime: z.string().datetime().nullable().optional(),
  dailyEndTime: z.string().datetime().nullable().optional(),
  weeklyDays: z.array(z.number().min(1).max(7)).optional(),
  monthlyWeeks: z.array(z.number().min(1).max(5)).optional(),
  yearlyMonths: z.array(z.number().min(1).max(12)).optional(),

  notifDelay: z
    .number()
    .min(0, "Le délai doit être au moins 1")
    .nullable()
    .optional(),
  notifDelayUnit: z.enum(["minutes", "hours"]).optional(),
});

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
    const category = searchParams.get("category");
    const completedParam = searchParams.get("completed");

    const whereClause: any = {
      userId: Number(userPayload.userId),
    };

    // ✅ Par défaut, completed = false si non précisé
    if (completedParam !== null) {
      if (completedParam.toLowerCase() === "true") {
        whereClause.completed = true;
      } else if (completedParam.toLowerCase() === "false") {
        whereClause.completed = false;
      }
      // Valeur invalide => aucun filtre appliqué
    } else {
      whereClause.completed = false;
    }

    if (
      category &&
      ["DAILY", "WEEKLY", "MONTHLY", "YEARLY", "WISH"].includes(category)
    ) {
      whereClause.category = category;
    }

    let orderBy: any = { createdAt: "desc" };

    switch (category) {
      case "DAILY":
        orderBy = [{ dailyStartTime: "asc" }, { createdAt: "desc" }];
        break;
      case "WISH":
        orderBy = [{ priority: "desc" }, { createdAt: "desc" }];
        break;
    }

    let tasks = await prisma.task.findMany({
      where: whereClause,
      orderBy: Array.isArray(orderBy) ? orderBy : [orderBy],
    });

    // Post-tri DAILY
    if (category === "DAILY") {
      tasks = tasks.sort((a, b) => {
        if (!a.dailyStartTime && b.dailyStartTime) return 1;
        if (a.dailyStartTime && !b.dailyStartTime) return -1;
        if (a.dailyStartTime && b.dailyStartTime) {
          return (
            new Date(a.dailyStartTime).getTime() -
            new Date(b.dailyStartTime).getTime()
          );
        }
        return 0;
      });
    }

    const getMinJsonNumber = (
      field: unknown,
      transformFn?: (val: number) => number
    ): number => {
      if (!Array.isArray(field)) return 999;
      const numbers = field.map(Number);
      return Math.min(...(transformFn ? numbers.map(transformFn) : numbers));
    };

    const normalizeDay = (d: number) => (d === 0 ? 7 : d);

    if (category === "WEEKLY") {
      tasks.sort(
        (a, b) =>
          getMinJsonNumber(a.weeklyDays, normalizeDay) -
          getMinJsonNumber(b.weeklyDays, normalizeDay)
      );
    }

    if (category === "MONTHLY") {
      tasks.sort(
        (a, b) =>
          getMinJsonNumber(a.monthlyWeeks) - getMinJsonNumber(b.monthlyWeeks)
      );
    }

    if (category === "YEARLY") {
      tasks.sort(
        (a, b) =>
          getMinJsonNumber(a.yearlyMonths) - getMinJsonNumber(b.yearlyMonths)
      );
    }

    return withCors(successResponse(tasks));
  } catch (error) {
    console.error("Erreur lors de la récupération des tâches:", error);
    return withCors(errorResponse("Erreur interne du serveur", 500));
  }
}

export async function POST(request: NextRequest) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return withCors(errorResponse("Non authentifié", 401));
    }

    const body = await request.json();
    const {
      title,
      description,
      priority,
      category,
      type,
      dailyStartTime,
      dailyEndTime,
      weeklyDays,
      monthlyWeeks,
      yearlyMonths,
      sendNotif,
      notifDelay, // ✅
      notifDelayUnit, // ✅
    } = createTaskSchema.parse(body);

    const data: any = {
      title,
      description,
      priority,
      category,
      type,
      userId: Number(userPayload.userId),
      sendNotif,
    };

    if (category === "DAILY") {
      data.dailyStartTime = dailyStartTime ? new Date(dailyStartTime) : null;
      data.dailyEndTime = dailyEndTime ? new Date(dailyEndTime) : null;

      if (sendNotif) {
        data.notifDelay = notifDelay ?? null;
        data.notifDelayUnit = notifDelayUnit ?? null;
      }
    }

    if (category === "WEEKLY") {
      data.weeklyDays = weeklyDays ?? [];
    }

    if (category === "MONTHLY") {
      data.monthlyWeeks = monthlyWeeks ?? [];
    }

    if (category === "YEARLY") {
      data.yearlyMonths = yearlyMonths ?? [];
    }

    const task = await prisma.task.create({ data });

    return withCors(successResponse(task, "Tâche créée avec succès"));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return withCors(errorResponse(error.errors[0].message, 400));
    }
    console.log("Erreur lors de la création de la tâche:", error);
    return withCors(errorResponse("Erreur interne du serveur", 500));
  }
}

// Handler OPTIONS pour le préflight CORS
export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }));
}
