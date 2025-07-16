"use client"; // ← uniquement pour App Router
import { useState } from "react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function MonProfil() {
  const [editing, setEditing] = useState(false);
  const [user, setUser] = useState({
    name: "Jean Dupont",
    email: "jean.dupont@example.com",
    phone: "+261 34 12 345 67",
  });

  const handleSave = () => {
    setEditing(false);
    // TODO: Envoyer les données modifiées à l'API
  };

  return (
    <div className="max-w-xl mx-auto mt-10">
      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold">Mon Profil</h2>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700">Nom</label>
            <Input
              value={user.name}
              disabled={!editing}
              onChange={(e) => setUser({ ...user, name: e.target.value })}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">Email</label>
            <Input
              value={user.email}
              disabled={!editing}
              onChange={(e) => setUser({ ...user, email: e.target.value })}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">
              Téléphone
            </label>
            <Input
              value={user.phone}
              disabled={!editing}
              onChange={(e) => setUser({ ...user, phone: e.target.value })}
            />
          </div>

          <div className="pt-4">
            {editing ? (
              <Button onClick={handleSave}>Enregistrer</Button>
            ) : (
              <Button onClick={() => setEditing(true)}>Modifier</Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
