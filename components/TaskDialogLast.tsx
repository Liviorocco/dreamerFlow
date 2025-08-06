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

const taskSchema = z.object({
  title: z.string().min(1, "Le titre est requis").max(100),
  description: z.string().max(500).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  type: z.enum(["TODO", "GOAL", "WISH"]),
  dueDate: z.string().optional(),
  dailyStartTime: z.string().optional(),
  dailyEndTime: z.string().optional(),
  weeklyDays: z.array(z.number()).optional(),
  monthlyWeeks: z.array(z.number()).optional(),
  yearlyMonths: z.array(z.number()).optional(),
  sendNotif: z.boolean().optional(),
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

export function TaskDialogLast({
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
      weeklyDays: [],
      monthlyWeeks: [],
      yearlyMonths: [],
      sendNotif: false,
    },
  });

  const priority = watch("priority");
  const dailyStartTime = watch("dailyStartTime");

  useEffect(() => {
    if (task) {
      setCategory(task.category);
      reset({
        title: task.title,
        description: task.description || "",
        priority: task.priority,
        type: task.type,
        dailyStartTime: formatTime(task.dailyStartTime) || "",
        dailyEndTime: formatTime(task.dailyEndTime) || "",
        weeklyDays: task.weeklyDays || [],
        monthlyWeeks: task.monthlyWeeks || [],
        yearlyMonths: task.yearlyMonths || [],
        sendNotif: task.sendNotif ?? false,
      });
    } else {
      reset({
        title: "",
        description: "",
        priority: "MEDIUM",
        type: "TODO",
        dailyStartTime: "",
        dailyEndTime: "",
        weeklyDays: [],
        monthlyWeeks: [],
        yearlyMonths: [],
        sendNotif: false,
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

  const parseCheckboxValues = (values: any): number[] => {
    if (!values) return [];
    return Array.isArray(values)
      ? values.map((v) => Number(v))
      : [Number(values)];
  };

  const onSubmit = async (data: TaskFormData) => {
    if (!category) return;

    setIsSubmitting(true);
    try {
      const payload: any = {
        ...data,
        category,
        dailyStartTime: data.dailyStartTime || undefined,
        dailyEndTime: data.dailyEndTime || undefined,
      };

      if (category === "DAILY") {
        payload.dailyStartTime = toLocalDateTime(data.dailyStartTime as any);
        payload.dailyEndTime = toLocalDateTime(data.dailyEndTime as any);
      } else if (category === "WEEKLY") {
        payload.weeklyDays = parseCheckboxValues(data.weeklyDays);
      } else if (category === "MONTHLY") {
        payload.monthlyWeeks = parseCheckboxValues(data.monthlyWeeks);
      } else if (category === "YEARLY") {
        payload.yearlyMonths = parseCheckboxValues(data.yearlyMonths);
      }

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

  // --- Nouvelle logique de désactivation progressive ---

  const renderCategoryFields = () => {
    switch (category || categs) {
      case "DAILY":
        return (
          <div className="flex space-x-4">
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
        const selectedDays = watch("weeklyDays") || [];
        const maxSelectedDay = selectedDays.length
          ? Math.max(...selectedDays)
          : 0;

        const options = weeklyDaysOptions.map((d) => ({
          label: d.label,
          value: d.value.toString(),
          disabled: maxSelectedDay ? d.value < maxSelectedDay : false,
        }));

        const handleChange = (value: string[]) => {
          const filtered = value
            .map(Number)
            .filter((v) => !maxSelectedDay || v >= maxSelectedDay)
            .sort((a, b) => a - b);

          setValue("weeklyDays", filtered, {
            shouldValidate: true,
            shouldDirty: true,
          });
        };

        return (
          <div>
            <Label>Jours</Label>
            <AntdSelect
              mode="multiple"
              allowClear
              placeholder="Sélectionner les jours"
              style={{ width: "100%" }}
              value={selectedDays.map(String)}
              onChange={handleChange}
              options={options}
              getPopupContainer={(trigger) => trigger.parentNode}
            />
          </div>
        );
      }

      case "MONTHLY": {
        const selectedWeeks = watch("monthlyWeeks") || [];
        const maxSelectedWeek = selectedWeeks.length
          ? Math.max(...selectedWeeks)
          : 0;

        const options = weeklyOptions.map((week) => ({
          label: week.label,
          value: week.value.toString(),
          disabled: maxSelectedWeek ? week.value < maxSelectedWeek : false,
        }));

        const handleChange = (value: string[]) => {
          const filtered = value
            .map(Number)
            .filter((v) => !maxSelectedWeek || v >= maxSelectedWeek)
            .sort((a, b) => a - b);

          setValue("monthlyWeeks", filtered, {
            shouldValidate: true,
            shouldDirty: true,
          });
        };

        return (
          <div>
            <Label>Semaines</Label>
            <AntdSelect
              mode="multiple"
              allowClear
              placeholder="Sélectionner les semaines"
              style={{ width: "100%" }}
              value={selectedWeeks.map(String)}
              onChange={handleChange}
              options={options}
              getPopupContainer={(trigger) => trigger.parentNode}
            />
          </div>
        );
      }

      case "YEARLY": {
        const selectedMonths = watch("yearlyMonths") || [];
        const maxSelectedMonth = selectedMonths.length
          ? Math.max(...selectedMonths)
          : 0;

        const options = yearlyMonthsOptions.map((month) => ({
          label: month.label,
          value: month.value.toString(),
          disabled: maxSelectedMonth ? month.value < maxSelectedMonth : false,
        }));

        const handleChange = (value: string[]) => {
          const filtered = value
            .map(Number)
            .filter((v) => !maxSelectedMonth || v >= maxSelectedMonth)
            .sort((a, b) => a - b);

          setValue("yearlyMonths", filtered, {
            shouldValidate: true,
            shouldDirty: true,
          });
        };

        return (
          <div>
            <Label>Mois</Label>
            <AntdSelect
              mode="multiple"
              allowClear
              placeholder="Sélectionner les mois"
              style={{ width: "100%" }}
              value={selectedMonths.map(String)}
              onChange={handleChange}
              options={options}
              getPopupContainer={(trigger) => trigger.parentNode}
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
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {task
              ? "Modifier la tâche"
              : category === "WISH"
              ? "Nouveau souhait"
              : "Nouvelle tâche"}
          </DialogTitle>
          {/* <DialogDescription>
            {task
              ? "Modifiez les détails de votre tâche."
              : category
              ? category === "WISH"
                ? ""
                : ``
              : ""}
          </DialogDescription> */}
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
