"use client";

import { useEffect, useState } from "react";
import Confetti from "react-confetti";
import { motion } from "framer-motion";
import { useWindowSize } from "react-use";

export default function Congratulations({
  message = "Félicitations 🎉",
  onClose,
}: any) {
  const { width, height } = useWindowSize();
  const [showConfetti, setShowConfetti] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowConfetti(false), 5000); // 5s de confettis
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      {showConfetti && <Confetti width={width} height={height} />}
      <motion.div
        className="bg-white rounded-3xl shadow-2xl p-8 text-center max-w-md"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      >
        <h1 className="text-4xl font-extrabold text-pink-600 drop-shadow mb-2">
          🎉 {message}
        </h1>
        <p className="text-lg text-gray-700 mb-6">
          Tu as accompli quelque chose d'incroyable ! Continue comme ça ✨
        </p>
        <button
          onClick={onClose}
          className="mt-4 bg-pink-500 hover:bg-pink-600 text-white px-6 py-2 rounded-full transition"
        >
          Merci 😊
        </button>
      </motion.div>
    </div>
  );
}
