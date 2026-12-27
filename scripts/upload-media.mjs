import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

const profile = 'personal';
const region = 'eu-west-1';
const mediaDir = path.resolve('public/media');
const outputsPath = path.resolve('infra/terraform.tfstate');

if (!existsSync(mediaDir)) {
  console.error('public/media is missing. Restore the portfolio images locally before uploading.');
  process.exit(1);
}

function terraformOutput(name) {
  const result = spawnSync('terraform', ['-chdir=infra', 'output', '-raw', name], { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(result.stderr?.trim() || `Could not read Terraform output ${name}.`);
    process.exit(result.status || 1);
  }
  return result.stdout.trim();
}

if (!existsSync(outputsPath)) {
  console.error('Terraform state is missing. Apply infra before uploading media.');
  process.exit(1);
}

const bucket = terraformOutput('media_bucket');
const files = readdirSync(mediaDir).filter(name => /\.(jpe?g|png|webp|gif|avif)$/i.test(name));
if (!files.length) {
  console.error('No image files found in public/media.');
  process.exit(1);
}

const aws = process.platform === 'win32' ? 'aws.exe' : 'aws';
const env = { ...process.env, AWS_PROFILE: profile, AWS_REGION: region };

for (const file of files) {
  const source = path.join(mediaDir, file);
  const key = `media/${file}`;
  const contentType = file.toLowerCase().endsWith('.png') ? 'image/png'
    : file.toLowerCase().endsWith('.webp') ? 'image/webp'
    : file.toLowerCase().endsWith('.gif') ? 'image/gif'
    : file.toLowerCase().endsWith('.avif') ? 'image/avif'
    : 'image/jpeg';
  const upload = spawnSync(aws, [
    's3', 'cp', source, `s3://${bucket}/${key}`,
    '--profile', profile,
    '--region', region,
    '--content-type', contentType,
    '--cache-control', 'public,max-age=31536000,immutable',
  ], { env, encoding: 'utf8' });
  if (upload.status !== 0) {
    console.error(upload.stderr?.trim() || `Failed to upload ${file}.`);
    process.exit(upload.status || 1);
  }
  console.log(`Uploaded ${key}`);
}

console.log(`Uploaded ${files.length} media files to s3://${bucket}/media/`);
