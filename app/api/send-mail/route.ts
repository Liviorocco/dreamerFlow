import { readFileSync } from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

export async function POST(req: NextRequest) {
  try {
    console.log("Requête reçue pour l'envoi d'email");

    const { to, subject, link } = await req.json();

    console.log("to:", to, "subject:", subject, "link:", link);

    if (!to || !subject || !link) {
      return NextResponse.json(
        { message: "Paramètres manquants (to, subject, link)" },
        { status: 400 }
      );
    }

    const senderEmail = process.env.BREVO_SENDER;
    const apiKey = process.env.BREVO_API_KEY;

    if (!senderEmail || !apiKey) {
      return NextResponse.json(
        { message: "Erreur configuration serveur" },
        { status: 500 }
      );
    }

    // Lire le template HTML
    const filePath = path.join(process.cwd(), "emails", "verify-email.html");
    let html = readFileSync(filePath, "utf-8");

    // Remplacer {{link}} dans le template par le lien passé
    html = html.replace(/{{\s*link\s*}}/g, link);

    const response = await axios.post(
      "https://api.brevo.com/v3/smtp/email",
      {
        sender: { name: "Dreamerflow", email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      },
      {
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("Réponse de l'API Brevo:", response.data);

    return NextResponse.json({ message: "Email envoyé avec succès" });
  } catch (error) {
    console.error("Erreur envoi email:", error);
    return NextResponse.json(
      { message: "Erreur lors de l'envoi de l'email" },
      { status: 500 }
    );
  }
}
