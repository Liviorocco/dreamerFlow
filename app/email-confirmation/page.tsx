"use client";

import { MailCheck } from "lucide-react";

export default function EmailConfirmation() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E0F7FA] to-[#B2EBF2] flex items-center justify-center px-4 py-8">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center animate-fade-in">
        <div className="flex justify-center mb-4 text-[#00ACC1]">
          <MailCheck size={48} strokeWidth={1.5} />
        </div>
        <h1 className="text-2xl font-extrabold text-gray-800 mb-3">
          Vérifiez votre adresse email
        </h1>
        <p className="text-gray-600 mb-6">
          Nous vous avons envoyé un lien de confirmation. Veuillez cliquer
          dessus pour activer votre compte.
        </p>
        <div className="text-sm text-gray-500">
          Vous ne trouvez pas l’email ?
          <span className="block mt-1">
            Vérifiez vos spams ou dossiers de promotions.
          </span>
        </div>
      </div>
    </div>
  );
}
