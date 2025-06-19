import { NextRequest, NextResponse } from "next/server";
import { successResponse } from "@/lib/api-response";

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

export async function POST(request: NextRequest) {
  const response = successResponse(null, "Déconnexion réussie");

  response.cookies.set("auth-token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
  });

  return withCors(response);
}

// Handler OPTIONS pour le préflight CORS
export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }));
}
