import express from "express";
import http from "http";
import { Server } from "socket.io";
import { PrismaClient } from "@prisma/client";
import cron from "node-cron";
import {
  isSameDay,
  subHours,
  subDays,
  setDay,
  setHours,
  setMinutes,
} from "date-fns";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});
const prisma = new PrismaClient();

// --- SOCKET.IO AUTHENTIFICATION SIMPLE ---
io.on("connection", (socket) => {
  // L'utilisateur doit envoyer son userId après connexion
  socket.on("register", (userId: number) => {
    socket.join(`user_${userId}`);
    console.log(`User ${userId} registered to socket room`);
  });
});

// --- LOGIQUE DE NOTIFICATION ---
async function checkAndSendNotifications() {
  const now = new Date();

  const tasks = await prisma.task.findMany({
    where: { sendNotif: true, completed: false },
    include: { user: true },
  });

  for (const task of tasks) {
    let shouldNotify = false;
    let notifyTime: Date | null = null;

    if (task.category === "DAILY" && task.dailyEndTime) {
      notifyTime = subHours(new Date(task.dailyEndTime), 1);
      shouldNotify = isSameDay(now, notifyTime) && now >= notifyTime;
    }

    if (task.category === "WEEKLY" && task.weeklyDays) {
      const days: number[] = task.weeklyDays as any;
      for (const day of days) {
        const nextDay = setDay(new Date(), day, { weekStartsOn: 1 });
        const notifyDate = subDays(nextDay, 1);
        notifyTime = setHours(setMinutes(notifyDate, 0), 9);
        if (isSameDay(now, notifyTime) && now >= notifyTime) {
          shouldNotify = true;
          break;
        }
      }
    }

    // Ajoute ici la logique pour MONTHLY et YEARLY si besoin

    if (shouldNotify && task.userId) {
      io.to(`user_${task.userId}`).emit("task_notification", {
        taskId: task.id,
        title: task.title,
        message: "Vous avez une tâche à venir !",
      });
      console.log(
        `Notification envoyée à user_${task.userId} pour la tâche ${task.id}`
      );
    }
  }
}

// --- CRON : toutes les minutes ---
cron.schedule("* * * * *", async () => {
  await checkAndSendNotifications();
});

// --- DÉMARRAGE SERVEUR ---
const PORT = 4000;
server.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
