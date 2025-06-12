export const TYPE_TASK_OPTIONS = [
  { label: "A faire", value: "TODO" },
  { label: "Objectif", value: "GOAL" },
  { label: "Souhait", value: "WISH" },
];

export function getTypeTaskLabel(value: string): string {
  const found = TYPE_TASK_OPTIONS.find((opt) => opt.value === value);
  return found ? found.label : value;
}
