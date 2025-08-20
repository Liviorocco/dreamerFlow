"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Task } from "@/types/task";
import { Edit, Trash2, Calendar, Clock, Bell } from "lucide-react";
import { PacmanLoader, PropagateLoader } from "react-spinners";
import { getTypeTaskLabel } from "@/constants/typetaskoptions";
import { getPriorityDetails } from "@/constants/priorityOptions";
import { formatDate, formatTime } from "@/helpers/formatDate";
import {
  getMonthlyWeeksLabel,
  getWeeklyDaysLabel,
  getYearlyMonthsLabel,
} from "@/constants/renderConstant";
import { isSameDay, isYesterday, startOfDay, subDays } from "date-fns";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onToggleComplete: (id: string, completed: boolean) => void;
  highlighted?: boolean;
  activeTab?: string;
}

export function TaskCard({
  task,
  onEdit,
  onDelete,
  onToggleComplete,
  highlighted,
  activeTab,
}: TaskCardProps) {
  const [isCompleting, setIsCompleting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showWishCompleteDialog, setShowWishCompleteDialog] = useState(false);
  const [pendingCompleteChecked, setPendingCompleteChecked] = useState<
    boolean | null
  >(null);

  const handleToggleComplete = async (checked: boolean) => {
    if (task.category !== "DAILY" && !task.completed && checked) {
      setPendingCompleteChecked(checked);
      setShowWishCompleteDialog(true);
      return;
    } else if (task.category === "WISH" && task.completed && !checked) {
      return;
    }

    setIsCompleting(true);
    await onToggleComplete(task.id, checked);
    setIsCompleting(false);
  };

  const confirmWishCompletion = async () => {
    setShowWishCompleteDialog(false);
    if (pendingCompleteChecked !== null) {
      setIsCompleting(true);
      await onToggleComplete(task.id, pendingCompleteChecked);
      setIsCompleting(false);
      setPendingCompleteChecked(null);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    await onDelete(task.id);
    setIsDeleting(false);
  };

  const isYesterday = (date: any) =>
    isSameDay(startOfDay(date), startOfDay(subDays(new Date(), 1)));

  const shouldDisable = () => {
    if (isCompleting) return true;

    if (activeTab === "COMPLETED") {
      if (task.category !== "DAILY") return true;

      // Ici, category === "DAILY"
      const dailyDate = new Date(task.dailyStartTime as any);
      if (isYesterday(dailyDate)) return true;

      return false;
    }

    return false;
  };

  return (
    <div className="relative mb-2">
      {isDeleting && (
        <div className="absolute inset-0 z-20 bg-white/50  flex items-center justify-center rounded-md">
          <PacmanLoader className="h-3 w-3 " color="#2563eb" />
        </div>
      )}
      {isCompleting && (
        <div className="absolute inset-0 z-20 bg-white/50  flex items-center justify-center rounded-md">
          <PropagateLoader className="h-3 w-3 " color="#2563eb" />
        </div>
      )}
      <Card
        className={`transition-all duration-200 hover:shadow-lg
                      ${
                        task.completed
                          ? "bg-gray-200 border-gray-200"
                          : "bg-white hover:-translate-y-1"
                      }
                        ${
                          highlighted
                            ? "ring-4 ring-blue-400 bg-blue-50 animate-pulse"
                            : ""
                        }
  `}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3 flex-1">
              <Checkbox
                checked={task.completed}
                onCheckedChange={handleToggleComplete}
                disabled={shouldDisable()}
                className="mt-1 mr-0 sm:mt-7 sm:mr-4"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <h3
                    className={`font-semibold text-sm sm:text-base truncate ${
                      task.completed
                        ? "line-through text-gray-500"
                        : "text-gray-900"
                    }`}
                    title={task.title}
                  >
                    {task.title}
                  </h3>

                  <Badge
                    variant="outline"
                    className={`text-gray-500 shrink-0 ${
                      task?.completed ? "border-gray-500" : ""
                    }`}
                  >
                    {getTypeTaskLabel(task?.type)}
                  </Badge>

                  {task.sendNotif && (
                    <Bell
                      className="text-yellow-500 mt-[2px] sm:mt-[5px] shrink-0"
                      size={16}
                    />
                  )}
                </div>

                {task.description && (
                  <p
                    className={`hidden sm:block text-xs sm:text-sm mt-1 line-clamp-2 ${
                      task.completed
                        ? "line-through text-gray-400"
                        : "text-gray-600"
                    }`}
                  >
                    {task.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-1 ml-2">
              {activeTab !== "COMPLETED" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(task)}
                  className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600"
                >
                  <Edit className="h-4 w-4" />
                </Button>
              )}

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Supprimer la tâche</AlertDialogTitle>
                    <AlertDialogDescription>
                      Êtes-vous sûr de vouloir supprimer cette tâche ? Cette
                      action est irréversible.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      Supprimer
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <AlertDialog
                open={showWishCompleteDialog}
                onOpenChange={setShowWishCompleteDialog}
              >
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Confirmer l’accomplissement
                    </AlertDialogTitle>
                    {task.category === "WISH" && (
                      <AlertDialogDescription className="text-sm text-gray-500">
                        Vous êtes sur le point de marquer ce souhait comme
                        accompli. Cette action est irréversible.
                      </AlertDialogDescription>
                    )}
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel
                      onClick={() => setPendingCompleteChecked(null)}
                    >
                      Annuler
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={confirmWishCompletion}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      Confirmer
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0 ml-0 sm:ml-[40px]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            {/* Ligne d'infos (badges + calendrier + heures) */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-gray-500">
              <Badge
                variant="secondary"
                className={`text-[11px] sm:text-xs ${
                  getPriorityDetails(task.priority).class
                }`}
              >
                {getPriorityDetails(task.priority).label}
              </Badge>

              {task.category === "DAILY" && (
                <div className="flex items-center gap-1">
                  <span>📅</span>
                  <span className="whitespace-nowrap">
                    {(() => {
                      const todayName = new Date().toLocaleDateString("fr-FR", {
                        weekday: "long",
                      });
                      if (
                        !task.dayName ||
                        task.dayName.toLowerCase() === todayName.toLowerCase()
                      ) {
                        return "Aujourd'hui";
                      }
                      return task.dayName;
                    })()}
                  </span>
                </div>
              )}

              {task.dailyStartTime && (
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span className="whitespace-nowrap">
                    {task.dailyStartTime && formatTime(task.dailyStartTime)}
                    {task.dailyStartTime && task.dailyEndTime && " - "}
                    {task.dailyEndTime && formatTime(task.dailyEndTime)}
                  </span>
                </div>
              )}

              {task.dueDate && (
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  <span className="whitespace-nowrap">
                    {formatDate(task.dueDate)}
                  </span>
                </div>
              )}

              {task.weeklyDays && task.weeklyDays?.length > 0 && (
                <div className="flex items-center gap-1">
                  <span>📅</span>
                  <span className="truncate max-w-[180px] sm:max-w-none">
                    {getWeeklyDaysLabel(task.weeklyDays)}
                  </span>
                </div>
              )}

              {task.monthlyWeeks && task.monthlyWeeks?.length > 0 && (
                <div className="flex items-center gap-1">
                  <span>🗓️</span>
                  <span className="truncate max-w-[180px] sm:max-w-none">
                    {getMonthlyWeeksLabel(task.monthlyWeeks)}
                  </span>
                </div>
              )}

              {task.yearlyMonths && task.yearlyMonths?.length > 0 && (
                <div className="flex items-center gap-1">
                  <span>📆</span>
                  <span className="truncate max-w-[180px] sm:max-w-none">
                    {getYearlyMonthsLabel(task.yearlyMonths)}
                  </span>
                </div>
              )}
            </div>

            {/* Date de création à droite / en bas sur mobile */}
            <div className="hidden sm:flex items-center gap-1 text-[11px] sm:text-xs text-gray-400">
              <Clock className="h-3 w-3" />
              <span className="whitespace-nowrap">
                {formatDate(task.createdAt)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
