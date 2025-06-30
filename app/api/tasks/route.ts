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
  dailyStartTime: z.string().datetime().optional(),
  dailyEndTime: z.string().datetime().optional(),
  weeklyDays: z.array(z.number().min(1).max(7)).optional(),
  monthlyWeeks: z.array(z.number().min(1).max(5)).optional(),
  yearlyMonths: z.array(z.number().min(1).max(12)).optional(),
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

// GET - Récupérer toutes les tâches de l'utilisateur
export async function GET(request: NextRequest) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return withCors(errorResponse("Non authentifié", 401));
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");

    const whereClause: any = {
      userId: Number(userPayload.userId),
    };

    if (
      category &&
      ["DAILY", "WEEKLY", "MONTHLY", "YEARLY", "WISH"].includes(category)
    ) {
      whereClause.category = category;
    }

    // Définir l’ordre SQL initial selon la catégorie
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

    // 🔧 Fonction utilitaire pour extraire le min d’un champ JSON
    const getMinJsonNumber = (
      field: unknown,
      transformFn?: (val: number) => number
    ): number => {
      if (!Array.isArray(field)) return 999;
      const numbers = field.map(Number);
      return Math.min(...(transformFn ? numbers.map(transformFn) : numbers));
    };

    // 🔁 Transformation spéciale pour que Dimanche (0) vienne après Samedi (6)
    const normalizeDay = (d: number) => (d === 0 ? 7 : d);

    // 🔽 Tri JS pour WEEKLY
    if (category === "WEEKLY") {
      tasks.sort((a, b) => {
        return (
          getMinJsonNumber(a.weeklyDays, normalizeDay) -
          getMinJsonNumber(b.weeklyDays, normalizeDay)
        );
      });
    }

    // 🔽 Tri JS pour MONTHLY
    if (category === "MONTHLY") {
      tasks.sort((a, b) => {
        return (
          getMinJsonNumber(a.monthlyWeeks) - getMinJsonNumber(b.monthlyWeeks)
        );
      });
    }

    // 🔽 Tri JS pour YEARLY
    if (category === "YEARLY") {
      tasks.sort((a, b) => {
        return (
          getMinJsonNumber(a.yearlyMonths) - getMinJsonNumber(b.yearlyMonths)
        );
      });
    }

    return withCors(successResponse(tasks));
  } catch (error) {
    console.error("Erreur lors de la récupération des tâches:", error);
    return withCors(errorResponse("Erreur interne du serveur", 500));
  }
}

// POST - Créer une nouvelle tâche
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
    } = createTaskSchema.parse(body);

    const data: any = {
      title,
      description,
      priority,
      category,
      type,
      userId: Number(userPayload.userId), // conversion ici
      sendNotif,
    };

    if (category === "DAILY") {
      data.dailyStartTime = dailyStartTime ? new Date(dailyStartTime) : null;
      data.dailyEndTime = dailyEndTime ? new Date(dailyEndTime) : null;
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
