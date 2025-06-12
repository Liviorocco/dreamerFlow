import { format } from "date-fns";
import { fr } from "date-fns/locale";

export const formatDate = (dateString: string) => {
  try {
    return format(new Date(dateString), "dd MMM yyyy", { locale: fr });
  } catch {
    return "";
  }
};

//test

export const formatTime = (dateString: string) => {
  try {
    return format(new Date(dateString), "HH:mm", { locale: fr });
  } catch {
    return "";
  }
};
