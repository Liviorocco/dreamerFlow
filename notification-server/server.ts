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

function getWeekOfMonth(date: Date): number {
  const day = date.getDate();
  if (day <= 7) return 1;
  if (day <= 14) return 2;
  if (day <= 21) return 3;
  return 4; // du 22 à la fin du mois
}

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
      // Calcul du moment de notification (1h avant la fin)
      const notifyTime = subHours(new Date(task.dailyEndTime), 1);

      // On notifie si on est dans la même minute que notifyTime
      const diff = Math.abs(now.getTime() - notifyTime.getTime());
      if (isSameDay(now, notifyTime) && diff < 60 * 1000) {
        shouldNotify = true;
      }
    }

    if (task.category === "WEEKLY" && task.weeklyDays) {
      const days: number[] = task.weeklyDays as any;
      for (const day of days) {
        const targetDay = setDay(new Date(), day, { weekStartsOn: 1 });
        if (isSameDay(now, targetDay)) {
          const notifyTime = setHours(setMinutes(targetDay, 0), 13);
          if (
            now >= notifyTime &&
            now < setHours(setMinutes(targetDay, 1), 13)
          ) {
            shouldNotify = true;
            break;
          }
        }
      }
    }

    // MONTHLY (ex: [1, 2] = semaine 1 et 2 du mois)
    if (task.category === "MONTHLY" && task.monthlyWeeks) {
      const weeks: number[] = task.monthlyWeeks as any;

      const currentWeek = getWeekOfMonth(now);

      if (weeks.includes(currentWeek)) {
        // Notifie le lundi de la semaine concernée à 10h00
        const firstDayOfWeek = setDay(
          new Date(now.getFullYear(), now.getMonth(), now.getDate()),
          3,
          { weekStartsOn: 1 }
        );
        const notifyTime = setHours(setMinutes(firstDayOfWeek, 30), 8); // 10h00
        if (
          isSameDay(now, firstDayOfWeek) &&
          now >= notifyTime &&
          now < setHours(setMinutes(firstDayOfWeek, 30), 8)
        ) {
          shouldNotify = true;
        }
      }
    }

    if (task.category === "YEARLY" && task.yearlyMonths) {
      console.log("atooooooo");

      const months: number[] = task.yearlyMonths as any;
      const currentMonth = now.getMonth() + 1; // getMonth() est 0-indexé
      if (months.includes(currentMonth)) {
        console.log("amty volana ty");

        // Notifie le 1er du mois concerné à 11h00
        console.log("aaaaaaaa", now.getDate());

        if (now.getDate() === 15) {
          console.log("19 volana ty");

          const notifyTime = setHours(
            setMinutes(new Date(now.getFullYear(), now.getMonth(), 15), 30),
            8
          ); // 11h00
          if (
            now >= notifyTime &&
            now <
              setHours(
                setMinutes(new Date(now.getFullYear(), now.getMonth(), 15), 31),
                8
              )
          ) {
            console.log("tokony lasa ny notif");
            shouldNotify = true;
          }
        }
      }
    }

    // Ajoute ici la logique pour MONTHLY et YEARLY si besoin

    if (shouldNotify && task.userId) {
      let message = "";
      switch (task.category) {
        case "DAILY":
          const endDateTime = task.dailyEndTime
            ? moment(task.dailyEndTime).locale("fr").format("DD/MM/YYYY HH:mm")
            : "inconnue";
          message = `Rappel : La tâche "${task.title}" doit être terminée avant le ${endDateTime}. Veuillez la consulter.`;
          break;
        case "WEEKLY":
          message = `Rappel : La tâche "${task.title}" doit être terminée aujourd'hui. Veuillez la consulter.`;
          break;
        case "MONTHLY":
          message = `Rappel : La tâche "${task.title}" doit être terminée cette semaine. Veuillez la consulter.`;
          break;
        case "YEARLY":
          message = `Rappel : La tâche "${task.title}" doit être terminée ce mois-ci. Veuillez la consulter.`;
          break;
        default:
          message = `Rappel : La tâche "${task.title}" est à consulter.`;
      }

      io.to(`user_${task.userId}`).emit("task_notification", {
        taskId: task.id,
        title: task.title,
        message,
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
