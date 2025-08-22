"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { apiClient } from "@/lib/api-client";
import { Task } from "@/types/task";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TaskDialog } from "@/components/TaskDialog";
import { TaskCard } from "@/components/TaskCard";
import {
  Plus,
  LogOut,
  Calendar,
  Clock,
  CalendarDays,
  CalendarRange,
  Star,
  User,
  Bell,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { showCustomToast } from "@/components/ui/custom-toast";
import ProgressBar from "@/components/ui/progressbar";
import Loader from "@/components/ui/Loader";
import { useTaskNotifications } from "@/hooks/useTaskNotification";
import Congratulations from "@/components/Confetti";
import { AvatarImage } from "@radix-ui/react-avatar";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";

const daysOfWeek = [
  "Tous",
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
];

export default function Dashboard() {
  const { user, logout, loading: authLoading } = useAuth();

  const todayIndex = new Date().getDay();
  const adjustedIndex = todayIndex === 0 ? 7 : todayIndex;
  const todayLabel = daysOfWeek[adjustedIndex];

  // État pour la valeur sélectionnée
  const [selectedDay, setSelectedDay] = useState("Tous");

  useTaskNotifications(
    user && user.id !== undefined && user.id !== null ? +user.id : undefined,
    (notif) => {
      console.log("New notification received:", notif);
      setNewNotif(!newNotif);
    }
  );

  const [newNotif, setNewNotif] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [completedTasks, setCompletedTasks] = useState<Task[]>([]);
  const [activeTab, setActiveTab] = useState("DAILY");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [notifCount, setNotifCount] = useState<number>(0);
  const [listNotifications, setListNotifications] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [highlightedTaskId, setHighlightedTaskId] = useState<number | null>(
    null
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [showConfetti, setShowConfetti] = useState(false);
  const notifMenuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const tabsConfig = [
    {
      value: "DAILY",
      label: "Journalier",
      icon: Clock,
      color: "text-blue-600",
      optionLabel: "Journalier",
    },
    {
      value: "WEEKLY",
      label: "Hebdomadaire",
      icon: Calendar,
      color: "text-green-600",
      optionLabel: "Hebdomadaire",
    },
    {
      value: "MONTHLY",
      label: "Mensuel",
      icon: CalendarDays,
      color: "text-purple-600",
      optionLabel: "Mensuel",
    },
    {
      value: "YEARLY",
      label: "Annuel",
      icon: CalendarRange,
      color: "text-orange-600",
      optionLabel: "Annuel",
    },
    {
      value: "WISH",
      label: "Souhaits",
      icon: Star,
      color: "text-yellow-600",
      optionLabel: "Souhaits",
    },
    {
      value: "COMPLETED",
      label: "Accomplis",
      icon: Check,
      color: "text-green-700",
      optionLabel: "Tous",
    },
  ];

  const completedOptions = [
    tabsConfig.find((tab) => tab.value === "COMPLETED")!,
    ...tabsConfig.filter((tab) => tab.value !== "COMPLETED"),
  ];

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

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/auth");
      return;
    }
    if (user) {
      loadTasks(activeTab);
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const params =
      activeTab === "COMPLETED" ? { completed: true } : { category: activeTab };

    loadTasks(params);
  }, [activeTab]);

  useEffect(() => {
    if (user && user.id) {
      loadNotifications(+user.id);
    }
  }, [user && user.id, newNotif]);

  useEffect(() => {
    if (activeTab !== "COMPLETED") {
      setSelectedCategory("");
    }
  }, [activeTab]);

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

  const loadTasks = async (
    categoryOrParams?: string | Record<string, any>,
    withLoading: boolean = true
  ) => {
    try {
      if (withLoading) setIsLoading(true);

      let params: Record<string, any> | undefined;

      if (typeof categoryOrParams === "string") {
        params = { category: categoryOrParams };
      } else {
        params = categoryOrParams;
      }

      const response = await apiClient.getTasks(params);
      if (response.success && response.data) {
        setTasks(response.data);
        setCompletedTasks(response.data.filter((task) => task.completed));
      }
    } catch (error) {
      console.error("Error loading tasks:", error);
      toast.error("Erreur lors du chargement des tâches");
    } finally {
      if (withLoading) {
        setLoading(false);
        setIsLoading(false);
      }
    }
  };

  console.log("tasks", tasks);

  const filteredTasks = useMemo(() => {
    if (activeTab !== "DAILY") {
      return tasks;
    }

    if (selectedDay === "Tous") {
      return tasks; // pas de filtre
    }

    if (selectedDay === todayLabel) {
      return tasks.filter(
        (task) => !task.dayName || task.dayName === todayLabel
      );
    }

    return tasks.filter((task) => task.dayName === selectedDay);
  }, [tasks, selectedDay, todayLabel, activeTab]);

  const handleCreateTask = async (taskData: any) => {
    try {
      const response = await apiClient.createTask({
        ...taskData,
        category: taskData.category as any,
        dueDate: taskData.dueDate && new Date(taskData.dueDate).toISOString(),
      });
      if (response.success && response.data) {
        loadTasks(taskData.category, true);
        setActiveTab(taskData.category);
        showCustomToast({
          message: "Tâche créé avec succès!",
          type: "success",
        });
        setDialogOpen(false);
      } else {
        showCustomToast({
          message: response.error || "Erreur lors de la création de la tâche",
          type: "error",
        });
      }
    } catch (error) {
      console.error("Error creating task:", error);
      showCustomToast({
        message: "Erreur lors de la création de la tâche",
        type: "error",
      });
    }
  };

  const handleUpdateTask = async (id: string, updates: any) => {
    try {
      const response = await apiClient.updateTask(id, {
        ...updates,
        completed: !!updates.completed,
      });
      if (response.success && response.data) {
        loadTasks(activeTab, true);
        showCustomToast({
          message: "Tâche mise à jour avec succès!",
          type: "success",
        });
        setEditingTask(null);
        setDialogOpen(false);
      } else {
        showCustomToast({
          message:
            response.error || "Erreur lors de la mise à jour de la tâche",
          type: "error",
        });
      }
    } catch (error) {
      console.error("Error updating task:", error);
      showCustomToast({
        message: "Erreur lors de la mise à jour de la tâche",
        type: "error",
      });
    }
  };

  const handleCompleteTask = async (
    id: string,
    completed: boolean,
    task: any
  ) => {
    try {
      const updateData: any = {
        completed,
      };

      if (task.category === "WISH" && completed === true) {
        updateData.dateWishCompleted = new Date().toISOString();
      }

      const response = await apiClient.updateTask(id, updateData);

      if (response.success && response.data) {
        setTasks((prev) =>
          prev.map((task) => (task.id === id ? response.data! : task))
        );
        if (activeTab === "COMPLETED") {
          loadTasks({ category: selectedCategory, completed: true });
        } else {
          loadTasks(activeTab, true);
        }

        if (task.category !== "WISH") {
          showCustomToast({
            message: "Tâche mise à jour avec succès!",
            type: "success",
          });
        } else if (task.category === "WISH" && task.completed === false) {
          setShowConfetti(true);
        } else if (task.category === "WISH" && task.completed === true) {
          showCustomToast({
            message: "Tu y étais presque… et c’est déjà énorme.",
            type: "success",
          });
        }
      }
    } catch (error) {
      showCustomToast({
        message: "Erreur lors de la mise à jour de la tâche",
        type: "error",
      });
      console.error("Error updating task:", error);
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      const response = await apiClient.deleteTask(id);
      if (response.success) {
        setTasks((prev) => prev.filter((task) => task.id !== id));
        showCustomToast({
          message: "Tâche supprimée avec succès!",
          type: "success",
        });
        // loadTasks(activeTab, false);
      } else {
        showCustomToast({
          message:
            response.error || "Erreur lors de la suppression de la tâche",
          type: "error",
        });
      }
    } catch (error) {
      console.error("Error deleting task:", error);
      showCustomToast({
        message: "Erreur lors de la suppression de la tâche",
        type: "error",
      });
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const openEditDialog = (task: Task) => {
    setEditingTask(task);
    setDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingTask(null);
    setDialogOpen(true);
  };

  const handleMarkAsRead = async (notif: any) => {
    setActiveTab(notif.taskCategory);
    setHighlightedTaskId(notif.taskId);

    setTimeout(() => setHighlightedTaskId(null), 3000);
    setOpen(false);

    if (!notif.read) {
      await apiClient.markNotificationAsRead(notif.id);
      if (user && user.id) {
        loadNotifications(+user.id);
      }
    }
  };

  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    // Appel direct avec completed=true
    loadTasks({ category: value, completed: true });
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <>
      <div className="min-h-screen bg-gray-50 ">
        {/* Header */}
        {showConfetti && (
          <Congratulations onClose={() => setShowConfetti(false)} />
        )}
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
                    className="
                                absolute 
                                top-2 
                                left-1/2 -translate-x-1/2 w-[90%]     /* mobile : centré, 90% largeur */
                                sm:left-auto sm:right-2 sm:translate-x-0 sm:w-96 /* desktop : position d'origine */
                                bg-white shadow-lg rounded-lg z-50 max-h-96 overflow-y-auto border
                              "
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

        {/* <Header /> */}

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Mes Tâches
            </h2>
            <p className="text-gray-600">
              Organisez vos tâches par catégorie pour une meilleure productivité
            </p>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 gap-4">
              {/* Tabs en slider horizontal sur mobile */}
              <div className="w-full overflow-x-auto">
                <TabsList className="flex lg:grid lg:w-auto lg:grid-cols-6 gap-1 min-w-max">
                  {tabsConfig.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium transition-all duration-200 whitespace-nowrap"
                      >
                        <Icon className={`w-4 h-4 ${tab.color}`} />
                        <span className="hidden sm:inline">{tab.label}</span>
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto mt-2 sm:mt-0">
                <Button
                  onClick={openCreateDialog}
                  className="bg-blue-600 hover:bg-blue-700 transition-all duration-200 transform hover:scale-105 text-sm px-3 py-2"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Nouvelle tâche
                </Button>
                <Button
                  onClick={() => router.push("/batch")}
                  className="bg-emerald-600 hover:bg-emerald-700 transition-all duration-200 transform hover:scale-105 text-sm px-3 py-2"
                >
                  Planifier tâche
                </Button>
              </div>
            </div>

            <Loader loading={isLoading} />

            {activeTab == "DAILY" && (
              <div className="mb-4 w-full sm:w-64">
                <Select value={selectedDay} onValueChange={setSelectedDay}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choisir un jour" />
                  </SelectTrigger>
                  <SelectContent>
                    {daysOfWeek.map((day) => (
                      <SelectItem key={day} value={day}>
                        {day === todayLabel ? "Aujourd'hui" : day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {activeTab === "COMPLETED" && (
              <div className="mb-4 w-full sm:w-64">
                <Select
                  value={selectedCategory}
                  onValueChange={handleCategoryChange}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choisir une catégorie" />
                  </SelectTrigger>
                  <SelectContent>
                    {completedOptions.map((tab) => (
                      <SelectItem key={tab.value} value={tab.value}>
                        {tab.optionLabel}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {tabsConfig.map((tab) => (
              <TabsContent key={tab.value} value={tab.value} className="mt-6">
                <div className="">
                  {filteredTasks.length === 0 ? (
                    <Card className="col-span-full">
                      <CardContent className="flex flex-col items-center justify-center py-12">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                          <tab.icon className={`w-8 h-8 ${tab.color}`} />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {tab.value === "WISH"
                            ? "Aucun souhait pour le moment."
                            : tab.value === "COMPLETED"
                            ? "Rien d'accompli pour le moment."
                            : `Aucune tâche ${tab.label.toLowerCase()}`}
                        </h3>
                      </CardContent>
                    </Card>
                  ) : (
                    <div
                      className="flex flex-col gap-3 overflow-y-auto pr-2 sm:pr-3 -mr-2 sm:-mr-3"
                      style={{
                        // Mobile: laisse plus d'air; Desktop: conserve la hauteur fixe
                        maxHeight: "calc(100vh - 300px)",
                        height: "calc(100vh - 300px)",
                        WebkitOverflowScrolling: "touch",
                      }}
                    >
                      {filteredTasks?.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onEdit={openEditDialog}
                          onDelete={handleDeleteTask}
                          onToggleComplete={(id, completed) =>
                            handleCompleteTask(id, completed, task)
                          }
                          highlighted={highlightedTaskId === Number(task.id)}
                          activeTab={activeTab}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
          {activeTab !== "COMPLETED" && (
            <ProgressBar
              total={tasks?.length || 0}
              completed={completedTasks?.length || 0}
              activeTab={activeTab}
            />
          )}
        </main>

        <TaskDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          task={editingTask}
          categs={activeTab as any}
          onSave={
            editingTask
              ? (data) => handleUpdateTask(editingTask.id, data)
              : handleCreateTask
          }
        />
      </div>
    </>
  );
}
