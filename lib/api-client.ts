import {
  ApiResponse,
  User,
  Task,
  CreateTaskData,
  UpdateTaskData,
} from "@/types/task";

const API_BASE = "/api";

class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${API_BASE}${endpoint}`;

    const isFormData = options.body instanceof FormData;

    const headers: HeadersInit = {
      ...options.headers,
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
    };

    const config: RequestInit = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("API Error:", error);
      return {
        success: false,
        error: "Erreur de connexion au serveur",
      };
    }
  }

  // Auth methods
  async register(
    email: string,
    password: string,
    name?: string,
    profileImageFile?: File
  ) {
    const formData = new FormData();
    formData.append("email", email);
    formData.append("password", password);
    if (name) formData.append("name", name);
    if (profileImageFile) formData.append("profileImage", profileImageFile);

    return this.request<{ user: User; token: string }>("/auth/register", {
      method: "POST",
      body: formData,
    });
  }

  async login(email: string, password: string) {
    return this.request<{ user: User; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }

  async logout() {
    return this.request("/auth/logout", {
      method: "POST",
    });
  }

  async getCurrentUser() {
    return this.request<User>("/auth/me");
  }

  // Task methods
  async getTasks(params?: Record<string, any>) {
    const query = params
      ? "?" +
        Object.entries(params)
          .map(
            ([key, value]) =>
              `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
          )
          .join("&")
      : "";
    return this.request<Task[]>(`/tasks${query}`);
  }

  async createTask(taskData: CreateTaskData) {
    return this.request<Task>("/tasks", {
      method: "POST",
      body: JSON.stringify(taskData),
    });
  }

  async updateTask(id: string, updates: UpdateTaskData) {
    return this.request<Task>(`/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });
  }

  async deleteTask(id: string) {
    return this.request(`/tasks/${id}`, {
      method: "DELETE",
    });
  }

  async getNotifications(userId: number) {
    const params = userId ? `?userId=${userId}` : "";
    return this.request(`/notification${params}`);
  }

  async markNotificationAsRead(notificationId: number) {
    return this.request(`/notification/${notificationId}`, {
      method: "PATCH",
    });
  }

  async getCompletedWishes() {
    return this.request<Task[]>("/wishes");
  }

  async voteWish(id: number, vote: "positive" | "negative") {
    return this.request(`/wishes/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ vote }),
    });
  }

  async sendEmailResetLink(to: string, link: string) {
    return this.request<{ message: string }>("/email", {
      method: "POST",
      body: JSON.stringify({ to, link }),
    });
  }
}

export const apiClient = new ApiClient();
