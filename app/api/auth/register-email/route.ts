import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { hashPassword } from "@/lib/auth";
import path from "path";
import fs from "fs/promises";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const email = formData.get("email") as string | null;
    const password = formData.get("password") as string | null;
    const name = formData.get("name") as string | null;
    const file = formData.get("profileImage") as File | null;

    if (!email || !password) {
      return NextResponse.json({ message: "Champs requis" }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { message: "Email déjà utilisé" },
        { status: 400 }
      );
    }

    const hashedPassword = await hashPassword(password);

    let profileImageUrl: string | null = null;
    if (file) {
      const bytes = await file.arrayBuffer();
      const buffer = new Uint8Array(bytes);
      const fileName = `${Date.now()}-${file.name}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      const filePath = path.join(uploadDir, fileName);
      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(filePath, buffer);
      profileImageUrl = `/uploads/${fileName}`;
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name: name || null,
        profileImage: profileImageUrl,
        isEmailVerified: false,
        emailVerificationToken: verificationToken,
        emailVerificationTokenExpiresAt: expiresAt,
      },
    });

    const verifyUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/api/verify-email?token=${verificationToken}`;

    // Send email to the user
    const emailRes = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/api/send-mail`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: email,
          subject: "Confirmez votre adresse email",
          link: verifyUrl,
        }),
      }
    );

    const result = await emailRes.json();

    return NextResponse.json({
      message: "Inscription réussie. Veuillez vérifier votre email.",
    });
  } catch (error) {
    console.error("Erreur inscription:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}
