import { readFileSync } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import axios from "axios";

export async function POST(req: Request) {
  try {
    const { to, link } = await req.json();

    if (!to || !link) {
      console.warn("Paramètres manquants dans la requête POST /api/email");
      return NextResponse.json(
        { message: "Les paramètres 'to' et 'link' sont obligatoires" },
        { status: 400 }
      );
    }

    const senderEmail = process.env.BREVO_SENDER;
    const apiKey = process.env.BREVO_API_KEY;

    if (!senderEmail || !apiKey) {
      console.error("🚨 Variables d'environnement manquantes :");
      console.error("BREVO_SENDER =", senderEmail);
      console.error("BREVO_API_KEY =", apiKey);
      return NextResponse.json(
        { message: "Erreur de configuration du serveur" },
        { status: 500 }
      );
    }

    // Chemin vers le fichier HTML
    const filePath = path.join(process.cwd(), "emails", "reset-password.html");
    let html = readFileSync(filePath, "utf-8");

    // Remplacer {{link}} par le lien réel dans le HTML
    html = html.replace(/{{\s*link\s*}}/g, link);

    // Debug : Afficher les données envoyées à Brevo
    console.log("📤 Envoi email de réinitialisation :");
    console.log("À :", to);
    console.log("Lien :", link);
    console.log("Expéditeur :", senderEmail);

    const response = await axios.post(
      "https://api.brevo.com/v3/smtp/email",
      {
        sender: {
          name: "Dreamerflow",
          email: senderEmail,
        },
        to: [{ email: to }],
        subject: "Réinitialisation de mot de passe",
        htmlContent: html,
      },
      {
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("✅ Email envoyé avec succès :", response.data);
    return NextResponse.json({ message: "Email envoyé avec succès" });
  } catch (error: any) {
    console.error("❌ Erreur lors de l'envoi de l'email via Brevo :");
    console.error("Message :", error.message);
    console.error("Status :", error.response?.status);
    console.error("Data :", error.response?.data);

    return NextResponse.json(
      { message: "Erreur lors de l'envoi de l'email" },
      { status: 500 }
    );
  }
}
