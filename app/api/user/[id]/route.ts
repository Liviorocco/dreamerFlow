import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";
import path from "path";
import fs from "fs/promises";

const updateUserSchema = z.object({
  name: z.string().max(100).optional(),
  email: z.string().email().optional(),
});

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

export const dynamic = "force-dynamic";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userPayload = getUserFromRequest(request);
    if (!userPayload) {
      return withCors(errorResponse("Non authentifié", 401));
    }

    const userId = parseInt(params.id);
    if (isNaN(userId)) return withCors(errorResponse("ID invalide", 400));
    if (userId !== +userPayload.userId)
      return withCors(errorResponse("Accès refusé", 403));

    const formData = await request.formData();

    const name = formData.get("name") as string | null;
    const email = formData.get("email") as string | null;
    const file = formData.get("profileImage") as File | null;

    // Valider email et nom si présents
    const result = updateUserSchema.partial().safeParse({ name, email });

    if (!result.success) {
      const message = result.error.errors[0].message;
      return withCors(errorResponse(message, 400));
    }

    // Upload fichier image
    let profileImageUrl: string | undefined = undefined;

    if (file) {
      const buffer = new Uint8Array(await file.arrayBuffer());
      const fileName = `${Date.now()}-${file.name}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      const filePath = path.join(uploadDir, fileName);

      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(filePath, buffer);

      profileImageUrl = `/uploads/${fileName}`;
    }

    // Préparer les données à mettre à jour
    const updateData: any = {};
    if (result.data.name) updateData.name = result.data.name;
    if (result.data.email) updateData.email = result.data.email;
    if (profileImageUrl) updateData.profileImage = profileImageUrl;

    if (Object.keys(updateData).length === 0) {
      return withCors(errorResponse("Aucune donnée à mettre à jour", 400));
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        profileImage: true,
      },
    });

    return withCors(
      successResponse(updatedUser, "Utilisateur mis à jour avec succès")
    );
  } catch (error) {
    console.error("Erreur PUT:", error);
    return withCors(errorResponse("Erreur interne du serveur", 500));
  }
}

export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }));
}
