export const PRIORITY_OPTIONS = [
  {
    value: "LOW",
    label: "Faible",
    color: "bg-green-500",
    class: "bg-green-100 text-green-800 border-green-200",
  },
  {
    value: "MEDIUM",
    label: "Moyenne",
    color: "bg-yellow-500",
    class: "bg-yellow-100 text-yellow-800 border-yellow-200",
  },
  {
    value: "HIGH",
    label: "Élevée",
    color: "bg-red-500",
    class: "bg-red-100 text-red-800 border-red-200",
  },
];

export function getPriorityDetails(value: string): {
  label: string;
  color: string;
  class: string;
} {
  const found = PRIORITY_OPTIONS.find((opt) => opt.value === value);
  return (
    found ?? {
      label: value,
      color: "bg-gray-400",
      class: "text-gray-600 border-gray-400",
    }
  );
}
