import { S3Client, GetObjectCommand, ListObjectsV2Command, HeadObjectCommand } from "@aws-sdk/client-s3";

export const s3 = new S3Client({
  region: process.env.AWS_REGION ?? "ca-central-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export async function getLatestZipKey(): Promise<string | null> {
  const prefix = process.env.S3_PREFIX ?? "AB_peo/";

  // If a direct key is set in env, use it (bypasses ListBucket requirement)
  if (process.env.S3_ZIP_KEY) {
    return process.env.S3_ZIP_KEY;
  }

  // Try ListBucket first
  try {
    const res = await s3.send(
      new ListObjectsV2Command({
        Bucket: process.env.S3_BUCKET_NAME!,
        Prefix: prefix,
      })
    );
    const zips = (res.Contents ?? [])
      .filter((obj) => obj.Key?.endsWith(".zip"))
      .sort((a, b) => (b.LastModified?.getTime() ?? 0) - (a.LastModified?.getTime() ?? 0));
    if (zips.length > 0) return zips[0].Key ?? null;
  } catch {
    // ListBucket not permitted — fall through to date-based probe
  }

  // Probe for today's and yesterday's file using common Blueprint naming patterns
  const dates: string[] = [];
  for (let i = 0; i <= 7; i++) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
    const ym = d.toISOString().slice(0, 10);
    dates.push(ymd, ym);
  }

  const bucketName = process.env.S3_BUCKET_NAME!;
  const baseName = prefix.replace(/\/$/, "").split("/").pop() ?? "AB_peo";

  // Try fixed names first (Blueprint may overwrite the same file nightly)
  const fixedCandidates = [
    `${prefix}${baseName}.zip`,
    `${prefix}data.zip`,
    `${prefix}export.zip`,
    `${prefix}datafeed.zip`,
    `${prefix}feed.zip`,
    `${prefix}${baseName}_data.zip`,
  ];
  for (const key of fixedCandidates) {
    try {
      await s3.send(new HeadObjectCommand({ Bucket: bucketName, Key: key }));
      return key;
    } catch {
      // not found, try next
    }
  }

  // Try date-based names for the last 7 days
  for (const date of dates) {
    const candidates = [
      `${prefix}${baseName}_${date}.zip`,
      `${prefix}${date}.zip`,
      `${prefix}export_${date}.zip`,
      `${prefix}data_${date}.zip`,
    ];
    for (const key of candidates) {
      try {
        await s3.send(new HeadObjectCommand({ Bucket: bucketName, Key: key }));
        return key;
      } catch {
        // not found, try next
      }
    }
  }

  return null;
}

export async function downloadZip(key: string): Promise<Buffer> {
  const res = await s3.send(
    new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME!,
      Key: key,
    })
  );

  if (!res.Body) throw new Error("S3 returned empty body");

  const chunks: Uint8Array[] = [];
  for await (const chunk of res.Body as AsyncIterable<Uint8Array>) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
