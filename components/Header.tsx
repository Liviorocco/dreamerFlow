"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { apiClient } from "@/lib/api-client";
import { Bell, Clock, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Header() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [notifCount, setNotifCount] = useState<number>(0);
  const [listNotifications, setListNotifications] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const notifMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user && user.id) {
      loadNotifications(+user.id);
    }
  }, [user]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        notifMenuRef.current &&
        !notifMenuRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const loadNotifications = async (userId: number) => {
    try {
      const response = await apiClient.getNotifications(userId);
      if (response.success && response.data) {
        const data = response.data as any;

        setListNotifications(data.notifications);
        setNotifCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Error loading notifications:", error);
    }
  };

  const handleMarkAsRead = async (notif: any) => {
    if (!notif.read) {
      await apiClient.markNotificationAsRead(notif.id);
      if (user && user.id) loadNotifications(+user.id);
    }
    setOpen(false);
    // Tu peux router vers une autre page ici si tu veux
  };

  const handleSignOut = async () => {
    try {
      await logout();
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  if (!user) return null;

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900">TaskFlow</h1>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button className="relative" onClick={() => setOpen((v) => !v)}>
              <Bell className="w-6 h-6 text-gray-700" />
              {notifCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full px-1.5 py-0.5">
                  {notifCount}
                </span>
              )}
            </button>

            {open && (
              <div
                ref={notifMenuRef}
                className="absolute right-2 top-2 w-96 bg-white shadow-lg rounded-lg z-50 max-h-96 overflow-y-auto border"
              >
                <div className="p-2 font-semibold">Notifications</div>
                {listNotifications.length === 0 ? (
                  <div className="p-4 text-gray-500 text-sm">
                    Aucune notification
                  </div>
                ) : (
                  listNotifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`px-4 py-3 text-sm border-b last:border-b-0 cursor-pointer transition ${
                        !notif.read
                          ? "bg-blue-50 text-blue-900 font-semibold"
                          : "bg-white text-gray-700"
                      }`}
                      onClick={() => handleMarkAsRead(notif)}
                    >
                      {notif.message}
                      <div className="text-xs text-gray-400 mt-1">
                        {new Date(notif.createdAt).toLocaleString("fr-FR")}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            <div className="hidden sm:flex items-center space-x-2 text-sm text-gray-600">
              <span>Bienvenue,</span>
              <span className="font-medium">{user.name || user.email}</span>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-8 w-8 rounded-full"
                >
                  <Avatar className="h-8 w-8">
                    {user?.profileImage ? (
                      <AvatarImage
                        src={user?.profileImage}
                        alt="Photo de profil"
                      />
                    ) : (
                      <AvatarFallback className="bg-blue-100 text-blue-600">
                        <User className="h-4 w-4" />
                      </AvatarFallback>
                    )}
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuItem onClick={() => router.push("/profil")}>
                  <User className="mr-2 h-4 w-4" />
                  Mon profil
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Se déconnecter
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
