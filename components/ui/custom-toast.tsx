// components/ui/custom-toast.tsx
import { toast as sonnerToast } from "sonner";
import { CheckCircle, XCircle, Info, AlertTriangle } from "lucide-react";
import clsx from "clsx";

type ToastType = "success" | "error" | "info" | "warning";

interface CustomToastProps {
  message: string;
  type?: ToastType;
}

const toastColors = {
  success: "bg-green-100 text-green-800 border-green-400",
  error: "bg-red-100 text-red-800 border-red-400",
  info: "bg-blue-100 text-blue-800 border-blue-400",
  warning: "bg-yellow-100 text-yellow-800 border-yellow-600",
};

const toastIcons = {
  success: <CheckCircle className="w-5 h-5 text-green-600" />,
  error: <XCircle className="w-5 h-5 text-red-600" />,
  info: <Info className="w-5 h-5 text-blue-600" />,
  warning: <AlertTriangle className="w-5 h-5 text-yellow-600" />,
};

export function showCustomToast({ message, type = "info" }: CustomToastProps) {
  sonnerToast.custom(
    () => (
      <div
        className={clsx(
          "flex items-center gap-2 border px-4 py-3 rounded-md shadow-md max-w-[350px] min-w-[350px] min-h-[50px] ",
          toastColors[type]
        )}
      >
        {toastIcons[type]}
        <span className="text-sm">{message}</span>
      </div>
    ),
    {
      position: "top-right",
    }
  );
}
