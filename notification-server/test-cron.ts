import cron from "node-cron";

console.log("Test cron lancé !");
cron.schedule("*/10 * * * * *", () => {
  console.log("TICK", new Date());
});
