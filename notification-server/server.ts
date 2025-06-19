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
import moment from "moment";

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
  });
});

// --- LOGIQUE DE NOTIFICATION ---
async function checkAndSendNotifications() {
  const now = new Date();

  console.log("checkAndSendNotifications", now);

  const tasks = await prisma.task.findMany({
    where: { sendNotif: true, completed: false, isNotified: false },
    include: { user: true },
  });

  for (const task of tasks) {
    let shouldNotify = false;
    let notifyTime: Date | null = null;

    if (task.category === "DAILY" && task.dailyEndTime) {
      console.log("atoooo");

      // Calcul du moment de notification (1h avant la fin)
      const notifyTime = subHours(new Date(task.dailyEndTime), 1);

      // On notifie si on est dans la même minute que notifyTime
      const diff = Math.abs(now.getTime() - notifyTime.getTime());
      if (isSameDay(now, notifyTime) && diff < 60 * 1000) {
        console.log("mandeh notif");

        shouldNotify = true;
      }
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
      console.log("tokony ho lasa ny notif");

      const endDateTime = task.dailyEndTime
        ? moment(task.dailyEndTime).locale("fr").format("DD/MM/YYYY HH:mm")
        : "inconnue";

      const message = `Rappel : La tâche "${task.title}" doit être terminée avant le ${endDateTime}. Veuillez la consulter.`;

      io.to(`user_${task.userId}`).emit("task_notification", {
        taskId: task.id,
        title: task.title,
        message: "Vous avez une tâche en cours !",
      });

      await prisma.notification.create({
        data: {
          userId: task.userId,
          taskId: task.id,
          message,
          taskCategory: task.category,
          read: false,
        },
      });
      await prisma.task.update({
        where: { id: task.id },
        data: { isNotified: true },
      });
      console.log(
        `Notification envoyée à user_${task.userId} pour la tâche ${task.id}`
      );
    }
  }
}

// --- CRON : toutes les minutes ---
cron.schedule("*/10 * * * * *", async () => {
  try {
    await checkAndSendNotifications();
  } catch (err) {
    console.error("Erreur dans checkAndSendNotifications:", err);
  }
});

// --- DÉMARRAGE SERVEUR ---
const PORT = 4000;
server.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
