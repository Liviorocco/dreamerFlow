"use client";

import {
  useState,
  useEffect,
  createContext,
  useContext,
  ReactNode,
} from "react";
import { User } from "@/types/task";
import { apiClient } from "@/lib/api-client";
import { showCustomToast } from "@/components/ui/custom-toast";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (
    email: string,
    password: string,
    name?: string,
    profileImageFile?: File
  ) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const response = await apiClient.getCurrentUser();
      if (response.success && response.data) {
        setUser(response.data);
      } else {
        setUser(null);
      }
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await apiClient.login(email, password);
      if (response.success && response.data) {
        setUser(response.data.user);
        showCustomToast({
          message: "Bienvenue " + response.data.user.name,
          type: "success",
        });
        return true;
      } else {
        showCustomToast({
          message: response.error || "Email ou mot de passe incorrect",
          type: "error",
        });
        return false;
      }
    } catch (error) {
      showCustomToast({
        message: "Erreur lors de la connexion",
        type: "error",
      });
      return false;
    }
  };

  const register = async (
    email: string,
    password: string,
    name?: string,
    profileImageFile?: File
  ): Promise<boolean> => {
    try {
      const response = await apiClient.register(
        email,
        password,
        name,
        profileImageFile
      );
      if (response.success && response.data) {
        setUser(response.data.user);
        showCustomToast({
          message: "Inscription réussie, bienvenue " + response.data.user.name,
          type: "success",
        });
        return true;
      } else {
        showCustomToast({
          message: response.error || "Erreur lors de l'inscription",
          type: "error",
        });
        return false;
      }
    } catch (error) {
      showCustomToast({
        message: "Erreur lors de l'inscription",
        type: "error",
      });
      return false;
    }
  };

  const logout = async () => {
    try {
      await apiClient.logout();
      setUser(null);
      showCustomToast({
        message: "Déconnexion réussie",
        type: "success",
      });
    } catch (error) {
      showCustomToast({
        message: "Erreur lors de la déconnexion",
        type: "error",
      });
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
