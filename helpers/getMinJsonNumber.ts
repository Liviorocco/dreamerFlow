export const getMinJsonNumber = (
  field: any,
  transformFn?: (val: number) => number
) => {
  if (!Array.isArray(field)) return 999;
  const numbers = field.map(Number);
  return Math.min(...(transformFn ? numbers.map(transformFn) : numbers));
};
