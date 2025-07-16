import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { success: false, message: "Email est requis" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });

    // Toujours retourner succès pour éviter la fuite d’existence d'email
    if (!user) {
      return NextResponse.json({ success: true });
    }

    // Supprimer anciens tokens expirés ou liés à cet utilisateur (optionnel)
    const res = await prisma.passwordResetToken.deleteMany({
      where: {
        userId: user.id,
      },
    });

    console.log("Ancien token supprimé:", res);

    // Générer token
    const token = crypto.randomUUID();

    // Expiration dans 1 heure
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    });

    // Construire le lien avec token dans l’URL
    const resetLink = `${process.env.NEXT_PUBLIC_BASE_URL}/reset-password?token=${token}`;

    // Appeler API d'envoi d'email avec le lien
    const emailRes = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/api/email`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: email,
          link: resetLink,
        }),
      }
    );

    const result = await emailRes.json();
    console.log("Résultat envoi email:", result);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur request-password-reset:", error);
    return NextResponse.json(
      { success: false, message: "Erreur serveur" },
      { status: 500 }
    );
  }
}
