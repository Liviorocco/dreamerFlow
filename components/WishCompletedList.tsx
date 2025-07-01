"use client";

import { useEffect, useState } from "react";
import { Sparkles, ArrowBigDown, ArrowBigUp } from "lucide-react";
import dayjs from "dayjs";
import clsx from "clsx";
import { apiClient } from "@/lib/api-client";

interface Wish {
  id: number;
  title: string;
  description?: string | null;
  positiveVotes: number;
  negativeVotes: number;
  dateWishCompleted?: string | null;
}

export default function WishesList() {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loading, setLoading] = useState(false);
  const [votingIds, setVotingIds] = useState<number[]>([]);

  useEffect(() => {
    fetchWishes();
  }, []);

  const fetchWishes = async () => {
    setLoading(true);
    try {
      const response = await apiClient.getCompletedWishes();

      if (response.success && response.data) {
        setWishes(response.data as any);
      } else {
        console.error("Erreur chargement wishes:", response.error);
      }
    } catch (error) {
      console.error("Erreur chargement wishes:", error);
    }
    setLoading(false);
  };

  const handleVote = async (id: number, vote: "positive" | "negative") => {
    if (votingIds.includes(id)) return;
    setVotingIds((prev) => [...prev, id]);

    try {
      const response = await apiClient.voteWish(id, vote);
      if (response.success && response.data) {
        fetchWishes();
        setWishes((prev: any) =>
          prev.map((w: any) => (w.id === id ? response.data : w))
        );
      } else {
        console.error("Erreur vote:", response.error);
      }
    } catch (error) {
      console.error("Erreur vote:", error);
    }

    setVotingIds((prev) => prev.filter((vId) => vId !== id));
  };

  return (
    <section className="  px-4 py-20">
      <h2 className="text-3xl md:text-4xl font-bold mb-14 text-center text-gray-800">
        🌟 Top des souhaits réalisés ce mois-ci 🌟
      </h2>

      {loading ? (
        <div className="flex justify-center items-center py-10">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
        </div>
      ) : wishes.length === 0 ? (
        <p className="text-center text-gray-500">
          Aucun souhait pour l’instant.
        </p>
      ) : (
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 ">
          {wishes &&
            wishes.length > 0 &&
            wishes.map((wish: any) => (
              <div
                key={wish.id}
                className="relative bg-white border border-gray-200 rounded-xl p-6 shadow-xl hover:shadow-md transition"
              >
                <div className="absolute -top-4 -left-4 bg-yellow-100 text-yellow-600 px-3 py-1 rounded-full text-xs font-medium shadow flex items-center gap-1">
                  <Sparkles size={14} /> Réalisé
                </div>

                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  {wish.title}
                </h3>

                {wish.dateWishCompleted && (
                  <p className="text-xs text-gray-500 mb-3">
                    Réalisé le{" "}
                    {dayjs(wish.dateWishCompleted).format("DD MMM YYYY")}
                  </p>
                )}

                <p className="text-sm text-gray-700 mb-4">
                  {wish.description || "Pas de description disponible."}
                </p>

                <div className="flex justify-start gap-3 items-center text-sm pt-2 border-t border-gray-100">
                  <button
                    disabled={votingIds.includes(wish.id)}
                    onClick={() => handleVote(wish.id, "positive")}
                    className={clsx(
                      "flex items-center gap-1 text-green-600 hover:bg-green-100 rounded-full p-2 transition",
                      votingIds.includes(wish.id) &&
                        "opacity-50 cursor-not-allowed"
                    )}
                  >
                    <ArrowBigUp size={25} />
                  </button>

                  <div className="font-bold text-gray-500 text-xl">
                    {wish.totalVote}
                  </div>

                  <button
                    disabled={votingIds.includes(wish.id)}
                    onClick={() => handleVote(wish.id, "negative")}
                    className={clsx(
                      "flex items-center gap-1 text-red-500 hover:bg-red-100 rounded-full p-2 transition",
                      votingIds.includes(wish.id) &&
                        "opacity-50 cursor-not-allowed"
                    )}
                  >
                    <ArrowBigDown size={25} />
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}
    </section>
  );
}
