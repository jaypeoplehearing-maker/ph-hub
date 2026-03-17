import { S3Client, GetObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";

export const s3 = new S3Client({
  region: process.env.AWS_REGION ?? "ca-central-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export async function getLatestZipKey(): Promise<string | null> {
  const res = await s3.send(
    new ListObjectsV2Command({
      Bucket: process.env.S3_BUCKET_NAME!,
      Prefix: process.env.S3_PREFIX ?? "AB_peo/",
    })
  );

  const zips = (res.Contents ?? [])
    .filter((obj) => obj.Key?.endsWith(".zip"))
    .sort((a, b) => (b.LastModified?.getTime() ?? 0) - (a.LastModified?.getTime() ?? 0));

  return zips[0]?.Key ?? null;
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
