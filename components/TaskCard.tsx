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

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onToggleComplete: (id: string, completed: boolean) => void;
  highlighted?: boolean;
}

export function TaskCard({
  task,
  onEdit,
  onDelete,
  onToggleComplete,
  highlighted,
}: TaskCardProps) {
  const [isCompleting, setIsCompleting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showWishCompleteDialog, setShowWishCompleteDialog] = useState(false);
  const [pendingCompleteChecked, setPendingCompleteChecked] = useState<
    boolean | null
  >(null);

  console.log("task", task);

  const handleToggleComplete = async (checked: boolean) => {
    if (task.category === "WISH" && !task.completed && checked) {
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
                disabled={isCompleting}
                className="mt-1"
              />
              <div className="flex-1 min-w-0">
                <div className="flex gap-2">
                  <h3
                    className={`font-semibold ${
                      task.completed
                        ? "line-through text-gray-500"
                        : "text-gray-900"
                    }`}
                  >
                    {task.title}
                  </h3>
                  <Badge
                    variant="outline"
                    className={`text-gray-500 ${
                      task?.completed ? "border-gray-500" : ""
                    }`}
                  >
                    {getTypeTaskLabel(task?.type)}
                  </Badge>
                  {task.sendNotif && (
                    <Bell className="text-yellow-500 mt-[5px]" size={18} />
                  )}
                </div>
                {task.description && (
                  <p
                    className={`text-sm mt-1 ${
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
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(task)}
                className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600"
              >
                <Edit className="h-4 w-4" />
              </Button>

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
                    <AlertDialogDescription>
                      🎉 Félicitations ! Voulez-vous marquer ce souhait comme
                      accompli ? Cette action est irréversible.
                    </AlertDialogDescription>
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

        <CardContent className="pt-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Badge
                variant="secondary"
                className={getPriorityDetails(task.priority).class}
              >
                {getPriorityDetails(task.priority).label}
              </Badge>

              {task.category === "DAILY" && (
                <div className="flex items-center space-x-1 text-sm text-gray-500">
                  <span>📅</span>
                  <span>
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
                <div className="flex items-center space-x-1 text-sm text-gray-500">
                  <Clock className="h-3 w-3" />
                  <span>
                    {task.dailyStartTime && formatTime(task.dailyStartTime)}
                    {task.dailyStartTime && task.dailyEndTime && " - "}
                    {task.dailyEndTime && formatTime(task.dailyEndTime)}
                  </span>
                  {/* <span>{" / "}</span>
                  <span>{formatDate(task.dailyStartTime)}</span> */}
                </div>
              )}

              {task.dueDate && (
                <div className="flex items-center space-x-1 text-sm text-gray-500">
                  <Calendar className="h-3 w-3" />
                  <span>{formatDate(task.dueDate)}</span>
                </div>
              )}

              {task.weeklyDays && task.weeklyDays.length > 0 && (
                <div className="flex items-center space-x-1 text-sm text-gray-500">
                  <span>📅</span>
                  <span>{getWeeklyDaysLabel(task.weeklyDays)}</span>
                </div>
              )}

              {/* Semaines mensuelles */}
              {task.monthlyWeeks && task.monthlyWeeks.length > 0 && (
                <div className="flex items-center space-x-1 text-sm text-gray-500">
                  <span>🗓️</span>
                  <span>{getMonthlyWeeksLabel(task.monthlyWeeks)}</span>
                </div>
              )}

              {/* Mois annuels */}
              {task.yearlyMonths && task.yearlyMonths.length > 0 && (
                <div className="flex items-center space-x-1 text-sm text-gray-500">
                  <span>📆</span>
                  <span>{getYearlyMonthsLabel(task.yearlyMonths)}</span>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-1 text-xs text-gray-400">
              <Clock className="h-3 w-3" />
              <span>{formatDate(task.createdAt)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
