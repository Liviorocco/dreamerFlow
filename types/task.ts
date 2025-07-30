export interface Task {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
  priority: "LOW" | "MEDIUM" | "HIGH";
  category: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY" | "WISH";
  createdAt: string;
  updatedAt: string;
  userId: string;
  dueDate?: string | null;
  type?: any;
  dailyStartTime?: string | null;
  dailyEndTime?: string | null;
  weeklyDays?: number[] | null;
  monthlyWeeks?: number[] | null;
  yearlyMonths?: number[] | null;
  sendNotif?: boolean;
  dayName?: string | null;
}

export interface CreateTaskData {
  title: string;
  description?: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  category: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY" | "WISH";
  dueDate?: string;
}

export interface UpdateTaskData {
  title?: string;
  description?: string;
  completed?: boolean;
  priority?: "LOW" | "MEDIUM" | "HIGH";
  dueDate?: string;
}

export interface User {
  id: string;
  email: string;
  name?: string | null;
  createdAt: string;
  profileImage?: string | null;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
