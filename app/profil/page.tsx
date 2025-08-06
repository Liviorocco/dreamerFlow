"use client";

import { useState, useRef } from "react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import { useAuth } from "@/hooks/use-auth";
import { showCustomToast } from "@/components/ui/custom-toast";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export default function MonProfil() {
  const { user, loading: authLoading, refreshUser } = useAuth();

  const router = useRouter();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<{
    name: any;
    email: string;
    profileImage: string;
  }>({
    name: user?.name ?? "",
    email: user?.email ?? "",
    profileImage: user?.profileImage ?? "",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(false);

  if (authLoading || !user) {
    return <div className="text-center mt-10">Chargement du profil...</div>;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const imageUrl = URL.createObjectURL(file);
      setForm({ ...form, profileImage: imageUrl });
    }
  };

  const handleSave = async () => {
    if (!user?.id) return;

    const formData = new FormData();
    formData.append("name", form.name);
    formData.append("email", form.email);
    if (selectedFile) formData.append("profileImage", selectedFile);

    try {
      setLoading(true);
      const res = await fetch(`/api/user/${user.id}`, {
        method: "PUT",
        body: formData,
      });
      const json = await res.json();

      if (res.ok) {
        refreshUser();
        showCustomToast({ message: "Profil mis à jour", type: "success" });
        setEditing(false);
      } else {
        showCustomToast({ message: json.error || "Erreur", type: "error" });
      }
    } catch (error) {
      console.error(error);
      showCustomToast({ message: "Erreur réseau", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto mt-10">
      <Button
        variant="ghost"
        className="flex items-center mb-4 gap-2 text-gray-700 hover:text-gray-900"
        onClick={() => router.push("/dashboard")}
        aria-label="Retour au dashboard"
      >
        <ArrowLeft size={20} />
        Retour
      </Button>
      <Card>
        <CardHeader className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Mon Profil</h2>
          <div className="relative w-16 h-16">
            <Image
              src={form.profileImage || "/default-avatar.png"}
              alt="Photo de profil"
              fill
              className="rounded-full object-cover border border-gray-300"
            />
            {editing && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 bg-white p-1 rounded-full border shadow"
                title="Changer la photo"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-4 h-4 text-gray-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L9 21H4v-5L16.732 3.732z"
                  />
                </svg>
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleFileChange}
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <label className="text-sm font-medium text-gray-700">Nom</label>
            <Input
              value={form.name}
              disabled={!editing}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Email</label>
            <Input
              value={form.email}
              disabled={!editing}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div className="pt-4 flex justify-end space-x-2">
            {editing ? (
              <>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditing(false);
                    setForm({
                      name: user.name,
                      email: user.email,
                      profileImage: user.profileImage || "",
                    });
                    setSelectedFile(null);
                  }}
                >
                  Annuler
                </Button>
                <Button onClick={handleSave} disabled={loading}>
                  {loading ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </>
            ) : (
              <Button onClick={() => setEditing(true)}>Modifier</Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
