import { useEffect } from "react";
import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function useTaskNotifications(
  userId: number | undefined,
  onNotify: (notif: any) => void
) {
  useEffect(() => {
    if (!socket) {
      socket = io("http://localhost:4000");
    }

    socket.emit("register", userId);
    socket.on("task_notification", onNotify);

    return () => {
      socket?.off("task_notification", onNotify);
    };
  }, [userId, onNotify]);
}
