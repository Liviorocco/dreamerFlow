"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Select as AntdSelect } from "antd";

import { weeklyDaysOptions } from "@/constants/weekdays";
import { categoryLabels } from "@/constants/categorylabel";
import {
  weeklyOptions,
  yearlyMonthsOptions,
} from "@/constants/yearlymonthoption";
import { PRIORITY_OPTIONS } from "@/constants/priorityOptions";
import { formatTime } from "@/helpers/formatDate";
import { log } from "console";

// ⚠️ On stocke UN SEUL nombre pour weekly/monthly/yearly (compat backend gérée au submit)
const taskSchema = z.object({
  title: z.string().min(1, "Le titre est requis").max(100),
  description: z.string().max(500).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  type: z.enum(["TODO", "GOAL", "WISH"]),
  dueDate: z.string().optional(),
  dailyStartTime: z.string().optional(),
  dailyEndTime: z.string().optional(),

  // Un seul choix
  weeklyDay: z.number().optional(),
  monthlyWeek: z.number().optional(),
  yearlyMonth: z.number().optional(),

  // Notifications
  sendNotif: z.boolean().optional(),
  notifDelay: z.number().optional(),
  notifDelayUnit: z.enum(["minutes", "hours"]).optional(),
});

type TaskFormData = z.infer<typeof taskSchema>;

type CategoryType = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY" | "WISH";

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: any | null;
  onSave: (data: any) => void;
  categs?: any;
}

export function TaskDialog({
  open,
  onOpenChange,
  task,
  onSave,
  categs,
}: TaskDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [category, setCategory] = useState<CategoryType | null>(
    task?.category || null
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<TaskFormData>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "MEDIUM",
      type: "TODO",
      dailyStartTime: "",
      dailyEndTime: "",

      // valeurs unitaires
      weeklyDay: undefined,
      monthlyWeek: undefined,
      yearlyMonth: undefined,

      sendNotif: false,
      notifDelay: 0,
      notifDelayUnit: "minutes",
    },
  });

  const notifDelay = watch("notifDelay") ?? 0;
  const priority = watch("priority");
  const dailyStartTime = watch("dailyStartTime");

  useEffect(() => {
    if (task) {
      setCategory(task.category);

      // Compat : si ancien task.* est tableau, on prend le 1er élément
      const toSingle = (v: any, fallback?: number) =>
        Array.isArray(v) ? v[0] : typeof v === "number" ? v : fallback;

      reset({
        title: task.title,
        description: task.description || "",
        priority: task.priority,
        type: task.type,
        dailyStartTime: formatTime(task.dailyStartTime) || "",
        dailyEndTime: formatTime(task.dailyEndTime) || "",

        weeklyDay: toSingle(task.weeklyDay ?? task.weeklyDays, undefined),
        monthlyWeek: toSingle(task.monthlyWeek ?? task.monthlyWeeks, undefined),
        yearlyMonth: toSingle(task.yearlyMonth ?? task.yearlyMonths, undefined),

        sendNotif: task.sendNotif ?? false,
        notifDelay: task.notifDelay ?? 0,
        notifDelayUnit: task.notifDelayUnit ?? "minutes",
      });
    } else {
      reset({
        title: "",
        description: "",
        priority: "MEDIUM",
        type: "TODO",
        dailyStartTime: "",
        dailyEndTime: "",

        weeklyDay: undefined,
        monthlyWeek: undefined,
        yearlyMonth: undefined,

        sendNotif: false,
        notifDelay: 0,
        notifDelayUnit: "minutes",
      });
      setCategory(null);
    }
  }, [task, reset]);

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

  const onSubmit = async (data: TaskFormData) => {
    if (!category) return;

    setIsSubmitting(true);
    try {
      // Base payload
      const payload: any = {
        ...data,
        category,
        dailyStartTime: data.dailyStartTime || undefined,
        dailyEndTime: data.dailyEndTime || undefined,
      };

      // DAILY → convertir en Date locale

      if (category === "DAILY") {
        payload.dailyStartTime = toLocalDateTime(data.dailyStartTime as any);
        payload.dailyEndTime = toLocalDateTime(data.dailyEndTime as any);

        if (data.sendNotif) {
          payload.notifDelay = data.notifDelay;
          payload.notifDelayUnit = data.notifDelayUnit;
        }
      }

      // WEEKLY/MONTHLY/YEARLY → compat backend : renvoyer des tableaux
      if (category === "WEEKLY") {
        payload.weeklyDays =
          data.weeklyDay !== undefined ? [data.weeklyDay] : [];
      } else if (category === "MONTHLY") {
        payload.monthlyWeeks =
          data.monthlyWeek !== undefined ? [data.monthlyWeek] : [];
      } else if (category === "YEARLY") {
        payload.yearlyMonths =
          data.yearlyMonth !== undefined ? [data.yearlyMonth] : [];
      }

      // Nettoyage : enlever les champs unitaires pour éviter le bruit côté API
      delete payload.weeklyDay;
      delete payload.monthlyWeek;
      delete payload.yearlyMonth;

      await onSave(payload);
      reset();
      setCategory(null);
      onOpenChange(false);
    } catch (error) {
      console.error("Error saving task:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    reset();
    setCategory(null);
    onOpenChange(false);
  };

  // Champs conditionnels par catégorie (version "un seul choix")
  const renderCategoryFields = () => {
    switch (category || categs) {
      case "DAILY":
        return (
          <div className="flex flex-col sm:flex-row sm:space-x-4 gap-3 sm:gap-0">
            <div className="flex-1">
              <Label>Heure de début</Label>
              <Input type="time" {...register("dailyStartTime")} />
            </div>
            <div className="flex-1">
              <Label>Heure de fin</Label>
              <Input
                type="time"
                {...register("dailyEndTime")}
                disabled={!dailyStartTime}
                className={
                  !dailyStartTime
                    ? "cursor-not-allowed opacity-50 bg-slate-400"
                    : ""
                }
              />
            </div>
          </div>
        );

      case "WEEKLY": {
        const selected = watch("weeklyDay");
        return (
          <div>
            <Label>Jour</Label>
            <AntdSelect
              allowClear
              placeholder="Sélectionner le jour"
              style={{ width: "100%" }}
              value={selected !== undefined ? String(selected) : undefined}
              onChange={(value) =>
                setValue("weeklyDay", value ? Number(value) : undefined, {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
              options={weeklyDaysOptions.map((d) => ({
                label: d.label,
                value: String(d.value),
              }))}
              getPopupContainer={(trigger) => trigger.parentNode as HTMLElement}
            />
          </div>
        );
      }

      case "MONTHLY": {
        const selected = watch("monthlyWeek");
        return (
          <div>
            <Label>Semaine</Label>
            <AntdSelect
              allowClear
              placeholder="Sélectionner la semaine"
              style={{ width: "100%" }}
              value={selected !== undefined ? String(selected) : undefined}
              onChange={(value) =>
                setValue("monthlyWeek", value ? Number(value) : undefined, {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
              options={weeklyOptions.map((w) => ({
                label: w.label,
                value: String(w.value),
              }))}
              getPopupContainer={(trigger) => trigger.parentNode as HTMLElement}
            />
          </div>
        );
      }

      case "YEARLY": {
        const selected = watch("yearlyMonth");
        return (
          <div>
            <Label>Mois</Label>
            <AntdSelect
              allowClear
              placeholder="Sélectionner le mois"
              style={{ width: "100%" }}
              value={selected !== undefined ? String(selected) : undefined}
              onChange={(value) =>
                setValue("yearlyMonth", value ? Number(value) : undefined, {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
              options={yearlyMonthsOptions.map((m) => ({
                label: m.label,
                value: String(m.value),
              }))}
              getPopupContainer={(trigger) => trigger.parentNode as HTMLElement}
            />
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      {/* Espace latéral mobile seulement */}
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {task
              ? "Modifier la tâche"
              : category === "WISH"
              ? "Nouveau souhait"
              : "Nouvelle tâche"}
          </DialogTitle>

          <DialogDescription>
            {task
              ? "Modifiez les détails de votre tâche."
              : category
              ? category === "WISH"
                ? "Créer un nouveau souhait"
                : `Créez une nouvelle tâche ${categoryLabels[
                    category
                  ].toLowerCase()}.`
              : "Veuillez choisir une catégorie de tâche."}
          </DialogDescription>
        </DialogHeader>

        {!category && !task ? (
          <div className="space-y-4 py-4">
            <p className="text-gray-600 font-medium text-center">
              Veuillez d'abord choisir le type de votre tâche
            </p>
            <Select
              onValueChange={(value) => setCategory(value as CategoryType)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choisir une catégorie" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(categoryLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {!task && (
              <div className="flex justify-end items-end">
                <Select
                  onValueChange={(value) => setCategory(value as CategoryType)}
                  defaultValue=""
                >
                  <SelectTrigger className="w-auto cursor-pointer">
                    <div className="flex items-center space-x-1 px-3 py-1">
                      <span>🔁 Changer de catégorie</span>
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(categoryLabels).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>Titre *</Label>
              <Input {...register("title")} placeholder="Titre de la tâche" />
              {errors.title && (
                <p className="text-sm text-red-600">{errors.title.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                {...register("description")}
                placeholder="Description détaillée"
                rows={3}
              />
              {errors.description && (
                <p className="text-sm text-red-600">
                  {errors.description.message}
                </p>
              )}
            </div>

            {category !== "WISH" && (
              <>
                <div className="space-y-2">
                  <Label>Priorité</Label>
                  <Select
                    value={priority}
                    onValueChange={(value) =>
                      setValue("priority", value as any)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner une priorité" />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center space-x-2">
                            <div
                              className={`w-2 h-2 ${option.color} rounded-full`}
                            />
                            <span>{option.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <Label>Recevoir une notification</Label>
                  <Switch
                    checked={watch("sendNotif")}
                    onCheckedChange={(checked) =>
                      setValue("sendNotif", checked, { shouldDirty: true })
                    }
                  />

                  {watch("sendNotif") && category === "DAILY" && (
                    <div className="flex items-center space-x-2">
                      <Input
                        type="number"
                        min={1}
                        className="w-16"
                        {...register("notifDelay", { valueAsNumber: true })}
                      />
                      <Select
                        value={watch("notifDelayUnit")}
                        onValueChange={(val) =>
                          setValue(
                            "notifDelayUnit",
                            val as "minutes" | "hours",
                            {
                              shouldDirty: true,
                              shouldValidate: true,
                            }
                          )
                        }
                      >
                        <SelectTrigger className="w-24">
                          <SelectValue placeholder="Unité" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="minutes">minutes</SelectItem>
                          <SelectItem value="hours">heures</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </>
            )}

            {renderCategoryFields()}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isSubmitting
                  ? "Enregistrement..."
                  : task
                  ? "Modifier"
                  : "Créer"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
