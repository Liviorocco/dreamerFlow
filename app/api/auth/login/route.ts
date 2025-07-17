import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePassword, generateToken } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(1, "Le mot de passe est requis"),
});

// Handler POST
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return withCors(errorResponse("Email ou mot de passe incorrect", 401));
    }

    if (!user.isEmailVerified) {
      return withCors(
        errorResponse("Veuillez confirmer votre adresse email.", 403)
      );
    }

    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      return withCors(errorResponse("Email ou mot de passe incorrect", 401));
    }

    const token = generateToken({ userId: String(user.id), email: user.email });

    const response = successResponse(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          createdAt: user.createdAt,
        },
        token,
      },
      "Connexion réussie"
    );

    response.cookies.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
    });

    return withCors(response);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return withCors(errorResponse(error.errors[0].message, 400));
    }
    console.error("Erreur lors de la connexion:", error);
    return withCors(errorResponse("Erreur interne du serveur", 500));
  }
}

// Handler OPTIONS pour le préflight CORS
export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }));
}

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
