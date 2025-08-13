"use client";

import { useEffect, useRef, useState } from "react";
import { addDays } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Plus,
  LogOut,
  Clock,
  User,
  Bell,
  Save,
  ArrowLeft,
  Trash,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvatarImage } from "@radix-ui/react-avatar";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { apiClient } from "@/lib/api-client";
import { useTaskNotifications } from "@/hooks/useTaskNotification";
import { showCustomToast } from "@/components/ui/custom-toast";

const daysOfWeek = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
];

function getRemainingDaysOfWeek() {
  const today = new Date();
  const currentDayIndex = today.getDay(); // 0 = Dimanche, 1 = Lundi, ..., 6 = Samedi

  // Convertir en index 0 = Lundi → 6 = Dimanche
  const adjustedIndex = currentDayIndex === 0 ? 6 : currentDayIndex - 1;

  const remainingDays = [];

  for (let i = adjustedIndex; i < 7; i++) {
    const date = addDays(today, i - adjustedIndex);
    remainingDays.push({
      label: daysOfWeek[i],
      date,
      iso: date.toISOString().split("T")[0],
    });
  }

  return remainingDays;
}

function getRemainingDays() {
  const today = new Date();
  const currentDay = today.getDay(); // 0=Dimanche, 1=Lundi, ..., 6=Samedi
  const normalized = currentDay === 0 ? 6 : currentDay - 1; // Lundi = 0

  return Array.from({ length: 7 - normalized }, (_, i) => {
    const date = addDays(today, i);
    return {
      label: daysOfWeek[normalized + i],
      date,
      iso: date.toISOString().split("T")[0],
    };
  });
}

type TimeByDay = {
  [date: string]: {
    startTime: string;
    endTime: string;
  };
};

type TaskInput = {
  title: string;
  description: string;
  priority: string;
  sendNotif: boolean;
  timeByDay: TimeByDay;
  [key: string]: any;
};

export default function AddDailyTasksPage() {
  const [tasks, setTasks] = useState<TaskInput[]>([
    {
      title: "",
      description: "",
      priority: "MEDIUM",
      sendNotif: false,
      timeByDay: {},
      notifDelay: 0,
      notifDelayUnit: "minutes",
    },
  ]);
  const [open, setOpen] = useState(false);
  const [notifCount, setNotifCount] = useState<number>(0);
  const notifMenuRef = useRef<HTMLDivElement>(null);
  const [listNotifications, setListNotifications] = useState<any[]>([]);
  const { user, logout } = useAuth();
  const [newNotif, setNewNotif] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string>("");

  const router = useRouter();

  useTaskNotifications(
    user && user.id !== undefined && user.id !== null ? +user.id : undefined,
    (notif: any) => {
      console.log("New notification received:", notif);
      setNewNotif(!newNotif);
    }
  );

  useEffect(() => {
    if (user && user.id) {
      loadNotifications(+user.id);
    }
  }, [user && user.id, newNotif]);

  type NotificationsResponse = {
    unreadCount: number;
    notifications: any[];
  };

  const loadNotifications = async (userId: number) => {
    try {
      const response = await apiClient.getNotifications(userId);
      if (response.success && response.data) {
        const data = response.data as NotificationsResponse;

        setListNotifications(data.notifications);
        setNotifCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Error loading notifications:", error);
    }
  };

  // Nouvel état pour gérer le jour sélectionné par tâche
  const [selectedDayByTask, setSelectedDayByTask] = useState<{
    [key: number]: string;
  }>({});

  const handleSignOut = async () => {
    try {
      await logout();
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const days = getRemainingDaysOfWeek();

  const handleTaskChange = (index: number, field: string, value: any) => {
    const updated = [...tasks];
    updated[index][field] = value;
    setTasks(updated);
  };

  const handleTimeChange = (
    taskIndex: number,
    dayIso: string,
    field: "startTime" | "endTime",
    value: string
  ) => {
    const updated = [...tasks];
    if (!updated[taskIndex].timeByDay[dayIso]) {
      updated[taskIndex].timeByDay[dayIso] = { startTime: "", endTime: "" };
    }
    updated[taskIndex].timeByDay[dayIso][field] = value;
    setTasks(updated);
  };

  const addTask = () => {
    setTasks([
      ...tasks,
      {
        title: "",
        description: "",
        priority: "MEDIUM",
        sendNotif: false,
        timeByDay: {},
        notifDelay: 0,
        notifDelayUnit: "minutes",
      },
    ]);
  };

  const toLocalDateTime = (time: string): Date | null => {
    if (!time) return null;
    const [hours, minutes] = time.split(":").map(Number);
    const now = new Date();
    return new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hours,
      minutes,
      0,
      0
    );
  };

  const submit = async () => {
    const payload = tasks.flatMap((task) => {
      const days = Object.entries(task.timeByDay);

      // Si aucun jour sélectionné, on envoie au moins un objet sans heure
      if (days.length === 0) {
        return [
          {
            title: task.title,
            description: task.description,
            priority: task.priority,
            category: "DAILY",
            sendNotif: task.sendNotif,
            dailyStartTime: null,
            dailyEndTime: null,
            dayName: selectedDay,
            notifDelay: task.notifDelay,
            notifDelayUnit: task.notifDelayUnit,
          },
        ];
      }

      // Sinon, on construit pour chaque jour sélectionné
      return days.map(([dateStr, times]) => {
        const { startTime, endTime } = times ?? {};

        return {
          title: task.title,
          description: task.description,
          priority: task.priority,
          category: "DAILY",
          sendNotif: task.sendNotif,
          dailyStartTime: toLocalDateTime(startTime || ""),
          dailyEndTime: toLocalDateTime(endTime || ""),
          dayName: selectedDay,
          notifDelay: task.notifDelay,
          notifDelayUnit: task.notifDelayUnit,
        };
      });
    });

    try {
      setLoading(true);
      const res = await fetch("/api/tasks/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (res.ok) {
        showCustomToast({
          message: "Planification des tâches avec succès!",
          type: "success",
        });
        router.push("/dashboard");
      } else {
        showCustomToast({
          message: `Erreur: ${json.message}`,
          type: "error",
        });
      }
    } catch (error) {
      console.error("Erreur lors de l’envoi:", error);
      showCustomToast({
        message: "Erreur interne lors de l’envoi des tâches",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const removeTask = (index: number) => {
    if (tasks.length === 1) return;
    const updated = [...tasks];
    updated.splice(index, 1);
    setTasks(updated);
  };

  return (
    <>
      <div className="min-h-screen bg-gray-50 ">
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className="inline-flex items-center justify-center w-[20%] h-[20%] ">
                    <img
                      src="/logo/logo.png"
                      alt="Logo"
                      className="w-full h-full object-contain"
                    />
                  </div>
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
                    <div className="p-2  font-semibold">Notifications</div>
                    {listNotifications.length === 0 ? (
                      <div className="p-4 text-gray-500 text-sm">
                        Aucune notification
                      </div>
                    ) : (
                      listNotifications.map((notif: any) => (
                        <div
                          key={notif.id}
                          className={`px-4 py-3 text-sm border-b last:border-b-0 cursor-pointer transition ${
                            !notif.read
                              ? "bg-blue-50 text-blue-900 font-semibold"
                              : "bg-white text-gray-700"
                          }`}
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
                  <span className="font-medium">
                    {user?.name || user?.email}
                  </span>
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-gray-900">
              Planifier des tâches journalières
            </h2>

            <button
              onClick={() => router.push("/dashboard")}
              className="p-2 rounded-full hover:bg-gray-100 transition"
              aria-label="Retour au dashboard"
            >
              <ArrowLeft className="w-6 h-6 text-gray-700 hover:text-black" />
            </button>
          </div>

          {tasks.map((task, index) => (
            <div
              key={index}
              className="border border-gray-200 bg-white rounded-2xl shadow p-6 space-y-4 mb-2"
            >
              <div className="flex items-end justify-end">
                {tasks.length > 1 && (
                  <button
                    onClick={() => removeTask(index)}
                    className=" text-red-600 hover:text-red-800 transition-colors"
                    aria-label="Supprimer la tâche"
                  >
                    <Trash className="w-5 h-5" />
                  </button>
                )}
              </div>
              <input
                type="text"
                placeholder="Titre"
                className="border p-3 w-full rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                value={task.title}
                onChange={(e) =>
                  handleTaskChange(index, "title", e.target.value)
                }
              />
              <textarea
                placeholder="Description"
                className="border p-3 w-full rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                value={task.description}
                onChange={(e) =>
                  handleTaskChange(index, "description", e.target.value)
                }
              />

              <div className="flex items-center gap-4">
                <select
                  className="border p-3 rounded-md focus:outline-none"
                  value={task.priority}
                  onChange={(e) =>
                    handleTaskChange(index, "priority", e.target.value)
                  }
                >
                  <option value="LOW">Faible</option>
                  <option value="MEDIUM">Moyenne</option>
                  <option value="HIGH">Haute</option>
                </select>

                <div className="flex items-center space-x-2">
                  <Label htmlFor={`notif-switch-${index}`}>
                    Recevoir une notification
                  </Label>
                  <Switch
                    id={`notif-switch-${index}`}
                    checked={task.sendNotif}
                    onCheckedChange={(checked) =>
                      handleTaskChange(index, "sendNotif", checked === true)
                    }
                  />
                  {task.sendNotif && (
                    <div className="flex items-center space-x-2 mt-2">
                      <input
                        type="number"
                        min={1}
                        className="w-16 border rounded-md p-2"
                        value={task.notifDelay || ""}
                        onChange={(e) =>
                          handleTaskChange(
                            index,
                            "notifDelay",
                            e.target.value ? Number(e.target.value) : ""
                          )
                        }
                        placeholder="Délai"
                        aria-label={`Délai notification tâche ${index + 1}`}
                      />
                      <select
                        className="border rounded-md p-2 w-24 cursor-pointer"
                        value={task.notifDelayUnit || ""}
                        onChange={(e) =>
                          handleTaskChange(
                            index,
                            "notifDelayUnit",
                            e.target.value
                          )
                        }
                        aria-label={`Unité délai notification tâche ${
                          index + 1
                        }`}
                      >
                        <option value="">Unité</option>
                        <option value="minutes">minutes</option>
                        <option value="hours">heures</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Partie modifiée "Horaires par jour" avec select */}
              <div className="mt-4">
                <h3 className="font-medium text-gray-600 mb-2">
                  Horaires par jour
                </h3>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <select
                    className="border p-2 rounded-md w-full sm:w-64 cursor-pointer"
                    value={selectedDayByTask[index] || ""}
                    onChange={(e) => {
                      const selectedIso = e.target.value;

                      const selectedDayObj = days.find(
                        (d) => d.iso === selectedIso
                      );

                      setSelectedDay(selectedDayObj?.label || "");
                      setSelectedDayByTask((prev) => ({
                        ...prev,
                        [index]: selectedIso,
                      }));
                    }}
                    aria-label={`Sélectionner un jour pour la tâche ${
                      index + 1
                    }`}
                  >
                    <option value="">Sélectionner un jour</option>
                    {days.map((day) => (
                      <option key={day.iso} value={day.iso}>
                        {day.label}
                      </option>
                    ))}
                  </select>

                  {selectedDayByTask[index] && (
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        className="border rounded-md p-2"
                        value={
                          task.timeByDay[selectedDayByTask[index]]?.startTime ||
                          ""
                        }
                        onChange={(e) =>
                          handleTimeChange(
                            index,
                            selectedDayByTask[index],
                            "startTime",
                            e.target.value
                          )
                        }
                        aria-label="Heure de début"
                      />
                      <span>à</span>
                      <input
                        type="time"
                        className="border rounded-md p-2"
                        value={
                          task.timeByDay[selectedDayByTask[index]]?.endTime ||
                          ""
                        }
                        onChange={(e) =>
                          handleTimeChange(
                            index,
                            selectedDayByTask[index],
                            "endTime",
                            e.target.value
                          )
                        }
                        aria-label="Heure de fin"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          <div className="flex flex-wrap gap-4 justify-start mt-6">
            <button
              onClick={addTask}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg shadow transition-transform transform hover:scale-105 flex items-center gap-2"
            >
              <Plus size={18} />
              Ajouter une autre tâche
            </button>

            <button
              onClick={submit}
              className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg shadow transition-transform transform hover:scale-105 flex items-center gap-2"
            >
              <Save size={18} />
              {loading ? "Envoi en cours..." : "Enregistrer toutes les tâches"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
