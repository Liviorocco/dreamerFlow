import fs from "fs";
import path from "path";

export async function getDictionary(
  locale: string,
  fileName: string
): Promise<any> {
  const filePath = path.join(
    process.cwd(),
    "public/locales",
    locale,
    `${fileName}.json`
  );

  const json = await fs.promises.readFile(filePath, "utf-8");
  return JSON.parse(json);
}
