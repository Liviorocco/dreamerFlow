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
import { CalendarDays } from "lucide-react";
import { Select as AntdSelect } from "antd";
import { weeklyDaysOptions } from "@/constants/weekdays";
import { categoryLabels } from "@/constants/categorylabel";
import {
  weeklyOptions,
  yearlyMonthsOptions,
} from "@/constants/yearlymonthoption";
import { PRIORITY_OPTIONS } from "@/constants/priorityOptions";
import { TYPE_TASK_OPTIONS } from "@/constants/typetaskoptions";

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

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: any | null;
  category: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY" | "WISH";
  onSave: (data: any) => void;
}

export function TaskDialog({
  open,
  onOpenChange,
  task,
  category,
  onSave,
}: TaskDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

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
  const type = watch("type");

  useEffect(() => {
    if (task) {
      reset({
        title: task.title,
        description: task.description || "",
        priority: task.priority,
        type: task.type,
        dailyStartTime: task.dailyStartTime
          ? task.dailyStartTime.split("T")[1]?.slice(0, 5)
          : "",
        dailyEndTime: task.dailyEndTime
          ? task.dailyEndTime.split("T")[1]?.slice(0, 5)
          : "",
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
    }
  }, [task, reset]);

  const toDateTime = (date: any, time: any) => {
    if (!date || !time) return undefined;
    // date = Date object, time = "HH:mm"
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return new Date(`${yyyy}-${mm}-${dd}T${time}:00`);
  };

  const parseCheckboxValues = (values: any): number[] => {
    if (!values) return [];
    return Array.isArray(values)
      ? values.map((v) => Number(v))
      : [Number(values)];
  };

  const onSubmit = async (data: TaskFormData) => {
    setIsSubmitting(true);

    try {
      const payload: any = {
        ...data,
        category,
        dailyStartTime: data.dailyStartTime || undefined,
        dailyEndTime: data.dailyEndTime || undefined,
      };

      if (category === "DAILY") {
        payload.dailyStartTime = toDateTime(new Date(), data.dailyStartTime);
        payload.dailyEndTime = toDateTime(new Date(), data.dailyEndTime);
      } else if (category === "WEEKLY") {
        payload.weeklyDays = parseCheckboxValues(data.weeklyDays);
      } else if (category === "MONTHLY") {
        payload.monthlyWeeks = parseCheckboxValues(data.monthlyWeeks);
      } else if (category === "YEARLY") {
        payload.yearlyMonths = parseCheckboxValues(data.yearlyMonths);
      }

      await onSave(payload);
      reset();
      onOpenChange(false);
    } catch (error) {
      console.error("Error saving task:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    reset();
    onOpenChange(false);
  };

  const renderCategoryFields = () => {
    switch (category) {
      case "DAILY":
        return (
          <div className="flex space-x-4">
            <div className="flex-1">
              <Label htmlFor="dailyStartTime">Heure de début</Label>
              <Input type="time" {...register("dailyStartTime")} />
            </div>
            <div className="flex-1">
              <Label htmlFor="dailyEndTime">Heure de fin</Label>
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

        const handleChange = (value: string[]) => {
          setValue("weeklyDays", value.map(Number), {
            shouldValidate: true,
            shouldDirty: true,
          });
        };

        const options = weeklyDaysOptions.map((option) => ({
          label: option.label,
          value: option.value.toString(),
        }));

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
        const handleChange = (value: string[]) => {
          setValue("monthlyWeeks", value.map(Number), {
            shouldValidate: true,
            shouldDirty: true,
          });
        };
        const options = weeklyOptions.map((week) => ({
          label: week.label,
          value: week.value.toString(),
        }));

        return (
          <div>
            <Label>Semaines</Label>
            <AntdSelect
              mode="multiple"
              allowClear
              placeholder="Sélectionner les semaines"
              style={{ width: "100%" }}
              value={selectedWeeks?.map(String)}
              onChange={handleChange}
              options={options}
              getPopupContainer={(trigger) => trigger.parentNode}
            />
          </div>
        );
      }

      case "YEARLY": {
        const selectedMonths = watch("yearlyMonths") || [];
        const handleChange = (value: string[]) => {
          setValue("yearlyMonths", value.map(Number), {
            shouldValidate: true,
            shouldDirty: true,
          });
        };
        const options = yearlyMonthsOptions.map((month) => ({
          label: month.label,
          value: month.value.toString(),
        }));

        return (
          <div>
            <Label>Mois</Label>
            <AntdSelect
              mode="multiple"
              allowClear
              placeholder="Sélectionner les mois"
              style={{ width: "100%" }}
              value={selectedMonths?.map(String)}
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
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {task ? "Modifier la tâche" : "Nouvelle tâche"}
          </DialogTitle>
          <DialogDescription>
            {task
              ? "Modifiez les détails de votre tâche."
              : `Créez une nouvelle tâche ${categoryLabels[
                  category
                ].toLowerCase()}.`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Titre *</Label>
            <Input
              id="title"
              {...register("title")}
              placeholder="Titre de la tâche"
              className="transition-all duration-200 focus:ring-2 focus:ring-blue-500"
            />
            {errors.title && (
              <p className="text-sm text-red-600">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...register("description")}
              placeholder="Description détaillée de la tâche"
              rows={3}
              className="resize-none transition-all duration-200 focus:ring-2 focus:ring-blue-500"
            />
            {errors.description && (
              <p className="text-sm text-red-600">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* {category !== "WISH" && (
            <div className="space-y-2">
              <Label htmlFor="type">Type</Label>
              <Select
                value={type}
                onValueChange={(value) => setValue("type", value as any)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner type" />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_TASK_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center space-x-2">
                        <span>{option.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )} */}

          <div className="space-y-2">
            <Label htmlFor="priority">Priorité</Label>
            <Select
              value={priority}
              onValueChange={(value) => setValue("priority", value as any)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner une priorité" />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 ${option.color} rounded-full`} />
                      <span>{option.label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {category !== "WISH" && (
            <div className="flex items-center space-x-2">
              <Label htmlFor="sendNotif">Recevoir une notification</Label>
              <Switch
                id="sendNotif"
                checked={watch("sendNotif")}
                onCheckedChange={(checked) =>
                  setValue("sendNotif", checked, { shouldDirty: true })
                }
              />
            </div>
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
              {isSubmitting ? "Enregistrement..." : task ? "Modifier" : "Créer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
