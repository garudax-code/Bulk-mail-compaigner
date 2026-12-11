import fs from "fs";
import path from "path";

export function cleanupTempFiles() {
  const folder = path.join(process.cwd(), "temp/csv");

  if (!fs.existsSync(folder)) return;

  const files = fs.readdirSync(folder);

  for (const file of files) {
    const filePath = path.join(folder, file);

    const stats = fs.statSync(filePath);

    const age = Date.now() - stats.mtimeMs;

    // delete files older than 1 hour

    if (age > 60 * 60 * 1000) {
      fs.unlinkSync(filePath);

      console.log("Deleted:", file);
    }
  }
}
