import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { awsCredentialsProvider } from '@vercel/oidc-aws-credentials-provider';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

const allowed = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

export async function savePortfolioImage(file: File) {
  const extension = allowed.get(file.type);
  if (!extension) throw new Error('Use a JPEG, PNG or WebP photo.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Use a photo smaller than 5 MB.');
  const name = `upload-${Date.now()}-${randomBytes(4).toString('hex')}.${extension}`;
  const key = `media/${name}`;
  const body = Buffer.from(await file.arrayBuffer());
  const bucket = process.env.MEDIA_BUCKET;
  if (bucket) {
    const region = process.env.DYNAMODB_REGION || 'eu-west-1';
    const roleArn = process.env.AWS_ROLE_ARN;
    const client = new S3Client(roleArn ? { region, credentials: awsCredentialsProvider({ roleArn }) } : { region });
    await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: file.type, CacheControl: 'public,max-age=31536000,immutable' }));
    return `/${key}`;
  }
  if (process.env.NODE_ENV === 'production' && !process.env.ALLOW_LOCAL_DATA) throw new Error('MEDIA_BUCKET is required in production');
  const directory = path.join(process.cwd(), 'public', 'media');
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, name), body);
  return `/${key}`;
}
