"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react"; // Optional: Install lucide-react or use any icon lib

export default function DownloadAppBanner() {
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const isBannerDismissed = localStorage.getItem("dismissDownloadBanner");

    if (isMobile && !isBannerDismissed) {
      setShowBanner(true);
    }
  }, []);

  const handleClose = () => {
    setShowBanner(false);
    localStorage.setItem("dismissDownloadBanner", "true");
  };

  if (!showBanner) return null;

  return (
    <div className="fixed top-3 left-3 right-3 z-50 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xl rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="flex items-center gap-3">
        <Download className="w-6 h-6 text-white" />
        <span className="text-sm sm:text-base font-medium">
          📲 Obtenez notre application mobile pour une meilleure expérience
          utilisateur !
        </span>
      </div>
      <div className="flex items-center gap-4">
        <a
          href="https://play.google.com/store/apps/details?id=com.votreapp"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-white text-blue-600 px-3 py-1.5 rounded-md text-sm font-semibold shadow hover:bg-gray-100 transition"
        >
          Pour Android
        </a>
        <a
          href="https://apps.apple.com/app/id1234567890"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-white text-blue-600 px-3 py-1.5 rounded-md text-sm font-semibold shadow hover:bg-gray-100 transition"
        >
          Pour iOS
        </a>
        <button
          onClick={handleClose}
          className="text-white hover:text-gray-200 transition"
          aria-label="Fermer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
