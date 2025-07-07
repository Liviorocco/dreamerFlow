export const weeklyDaysOptions = [
  { label: "Lundi", value: 1 },
  { label: "Mardi", value: 2 },
  { label: "Mercredi", value: 3 },
  { label: "Jeudi", value: 4 },
  { label: "Vendredi", value: 5 },
  { label: "Samedi", value: 6 },
  { label: "Dimanche", value: 0 },
];

export const getWeeklyDaysLabel = (days: number[]) => {
  return days
    .sort((a, b) => a - b)
    .map((day, index, arr) => {
      const label = weeklyDaysOptions.find((d) => d.value === day)?.label;
      return `${label}${index < arr.length - 1 ? ", " : ""}`;
    })
    .join("");
};

export const monthlyWeeksOptions = [
  { label: "Semaine 1", value: 1 },
  { label: "Semaine 2", value: 2 },
  { label: "Semaine 3", value: 3 },
  { label: "Semaine 4", value: 4 },
];

export const getMonthlyWeeksLabel = (weeks: number[]) => {
  return weeks
    .sort((a, b) => a - b)
    .map((week, index, arr) => {
      const label = monthlyWeeksOptions.find((w) => w.value === week)?.label;
      return `${label}${index < arr.length - 1 ? ", " : ""}`;
    })
    .join("");
};

export const yearlyMonthsOptions = [
  { label: "Janvier", value: 1 },
  { label: "Février", value: 2 },
  { label: "Mars", value: 3 },
  { label: "Avril", value: 4 },
  { label: "Mai", value: 5 },
  { label: "Juin", value: 6 },
  { label: "Juillet", value: 7 },
  { label: "Août", value: 8 },
  { label: "Septembre", value: 9 },
  { label: "Octobre", value: 10 },
  { label: "Novembre", value: 11 },
  { label: "Décembre", value: 12 },
];

export const getYearlyMonthsLabel = (months: number[]) => {
  return months
    .sort((a, b) => a - b)
    .map((month, index, arr) => {
      const label = yearlyMonthsOptions.find((m) => m.value === month)?.label;
      return `${label}${index < arr.length - 1 ? ", " : ""}`;
    })
    .join("");
};
