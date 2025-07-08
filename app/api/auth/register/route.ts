import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, generateToken } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";
import path from "path";
import fs from "fs/promises";

export const dynamic = "force-dynamic";

// Schéma de validation
const registerSchema = z.object({
  email: z.string().email("Email invalide"),
  password: z
    .string()
    .min(6, "Le mot de passe doit contenir au moins 6 caractères"),
  name: z.string().optional(),
});

// Headers CORS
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

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const name = formData.get("name") as string;
    const file = formData.get("profileImage") as File | null;

    // Valider les champs avec Zod
    const result = registerSchema.safeParse({ email, password, name });

    if (!result.success) {
      const message = result.error.errors[0].message;
      return withCors(errorResponse(message, 400));
    }

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      return withCors(
        errorResponse("Un utilisateur avec cet email existe déjà", 409)
      );
    }

    const hashedPassword = await hashPassword(password);

    // Upload du fichier image s'il existe
    let profileImageUrl: string | null = null;

    if (file) {
      const bytes = await file.arrayBuffer();
      const buffer = new Uint8Array(bytes); // ✅ CORRECTION ici

      const fileName = `${Date.now()}-${file.name}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      const filePath = path.join(uploadDir, fileName);

      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(filePath, buffer); // ✅ plus d'erreur ici

      profileImageUrl = `/uploads/${fileName}`;
    }

    // Création de l'utilisateur
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name: name || null,
        profileImage: profileImageUrl,
      },
      select: {
        id: true,
        email: true,
        name: true,
        profileImage: true,
        createdAt: true,
      },
    });

    // Générer le token JWT
    const token = generateToken({ userId: String(user.id), email: user.email });

    const response = successResponse({ user, token }, "Inscription réussie");

    response.cookies.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 jours
    });

    return withCors(response);
  } catch (error) {
    console.error("Erreur lors de l'inscription:", error);
    return withCors(errorResponse("Erreur interne du serveur", 500));
  }
}

// OPTIONS handler pour CORS preflight
export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }));
}
