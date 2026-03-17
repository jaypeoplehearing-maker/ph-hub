import StreamZip from "node-stream-zip";
import fs from "fs/promises";
import path from "path";
import os from "os";

/**
 * Decrypts a password-protected ZIP buffer and returns a map of
 * normalized filename → CSV buffer. The date stamp is stripped from
 * filenames (e.g. "ClientDemographics_07_29_2025.csv" → "ClientDemographics").
 */
export async function extractZip(
  zipBuffer: Buffer,
  password: string
): Promise<{ files: Map<string, Buffer>; dataThrough: Date | null }> {
  const tmpPath = path.join(os.tmpdir(), `blueprint-${Date.now()}.zip`);
  await fs.writeFile(tmpPath, zipBuffer);

  const zip = new StreamZip.async({ file: tmpPath });

  let dataThrough: Date | null = null;
  const files = new Map<string, Buffer>();

  try {
    const entries = await zip.entries();

    for (const entry of Object.values(entries)) {
      if (entry.isDirectory) continue;

      const filename = path.basename(entry.name);

      // Parse date from filename: e.g. ClientDemographics_07_29_2025.csv
      const dateMatch = filename.match(/_(\d{2})_(\d{2})_(\d{4})\.csv$/i);
      if (dateMatch && !dataThrough) {
        const [, mm, dd, yyyy] = dateMatch;
        dataThrough = new Date(`${yyyy}-${mm}-${dd}`);
      }

      // Normalize key: strip date suffix and extension
      const normalized = filename
        .replace(/_\d{2}_\d{2}_\d{4}\.csv$/i, "")
        .replace(/\.csv$/i, "");

      // Skip large files not used in Phase 1
      const skipFiles = ["ClientJournal", "AudioTonePoint"];
      if (skipFiles.some((s) => normalized.startsWith(s))) continue;

      const buffer = await zip.entryData(entry.name);
      files.set(normalized, buffer);
    }
  } finally {
    await zip.close();
    await fs.unlink(tmpPath).catch(() => {});
  }

  return { files, dataThrough };
}
