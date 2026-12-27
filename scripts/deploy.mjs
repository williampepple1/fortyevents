import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const profile = 'personal';
const region = 'eu-west-1';
const scope = 'williampepple1s-projects';
const project = 'fortyevents';
const env = { ...process.env, AWS_PROFILE: profile, AWS_REGION: region };
const aws = process.platform === 'win32' ? 'aws.exe' : 'aws';

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { env, encoding: 'utf8', stdio: options.input === undefined ? 'inherit' : ['pipe', 'inherit', 'inherit'], input: options.input, shell: process.platform === 'win32' && command !== process.execPath });
  if (result.error || result.status !== 0) {
    console.error(result.error?.message || `${command} ${args.join(' ')} failed.`);
    process.exit(result.status || 1);
  }
  return result;
}

function capture(command, args) {
  const result = spawnSync(command, args, { env, encoding: 'utf8', shell: process.platform === 'win32' });
  if (result.error || result.status !== 0) {
    console.error(result.error?.message || result.stderr?.trim() || `${command} failed.`);
    process.exit(result.status || 1);
  }
  return result.stdout.trim();
}

const identity = spawnSync(aws, ['sts', 'get-caller-identity', '--profile', profile, '--output', 'json'], { env, encoding: 'utf8' });
if (identity.error || identity.status !== 0) {
  console.error('AWS profile personal is unavailable or not signed in. No deployment was started.');
  console.error(identity.error?.message || identity.stderr?.trim());
  process.exit(1);
}
console.log('Deploying AWS backend to account ' + JSON.parse(identity.stdout).Account + ' with profile personal (eu-west-1).');

const secretsPath = '.env.production.local';
if (!existsSync(secretsPath)) {
  console.error('Create .env.production.local with ADMIN_PASSWORD_HASH and SESSION_SECRET. See README.');
  process.exit(1);
}
const values = parseEnv(readFileSync(secretsPath, 'utf8'));
if (!/^[a-f0-9]+:[a-f0-9]{128}$/i.test(values.ADMIN_PASSWORD_HASH || '') || (values.SESSION_SECRET || '').length < 48) {
  console.error('Production credentials are missing or invalid. See README.');
  process.exit(1);
}

run('terraform', ['-chdir=infra', 'init', '-input=false']);
run('terraform', ['-chdir=infra', 'apply', '-input=false', '-auto-approve']);
run(process.execPath, ['scripts/upload-media.mjs']);

const table = capture('terraform', ['-chdir=infra', 'output', '-raw', 'dynamodb_table']);
const mediaBaseUrl = capture('terraform', ['-chdir=infra', 'output', '-raw', 'media_base_url']);
const mediaBucket = capture('terraform', ['-chdir=infra', 'output', '-raw', 'media_bucket']);
const roleArn = capture('terraform', ['-chdir=infra', 'output', '-raw', 'vercel_role_arn']);

function upsertEnv(name, value, sensitive = false) {
  spawnSync('vercel', ['env', 'rm', name, 'production', '--yes', '--scope', scope], { env, encoding: 'utf8', stdio: 'ignore', shell: process.platform === 'win32' });
  const args = ['env', 'add', name, 'production', '--scope', scope, '--yes'];
  if (sensitive) args.push('--sensitive');
  run('vercel', args, { input: value });
}

run('vercel', ['link', '--yes', '--scope', scope, '--project', project]);
upsertEnv('DYNAMODB_TABLE', table);
upsertEnv('DYNAMODB_REGION', region);
upsertEnv('AWS_ROLE_ARN', roleArn);
upsertEnv('MEDIA_BASE_URL', mediaBaseUrl);
upsertEnv('NEXT_PUBLIC_MEDIA_BASE_URL', mediaBaseUrl);
upsertEnv('MEDIA_BUCKET', mediaBucket);
upsertEnv('ADMIN_USERNAME', values.ADMIN_USERNAME || 'admin');
upsertEnv('ADMIN_PASSWORD_HASH', values.ADMIN_PASSWORD_HASH, true);
upsertEnv('SESSION_SECRET', values.SESSION_SECRET, true);
if (values.SITE_URL) upsertEnv('SITE_URL', values.SITE_URL);
if (values.RESEND_API_KEY) upsertEnv('RESEND_API_KEY', values.RESEND_API_KEY, true);
if (values.RESEND_FROM_EMAIL) upsertEnv('RESEND_FROM_EMAIL', values.RESEND_FROM_EMAIL);
if (values.ENQUIRY_NOTIFY_EMAIL) upsertEnv('ENQUIRY_NOTIFY_EMAIL', values.ENQUIRY_NOTIFY_EMAIL);
if (values.ENQUIRY_NOTIFY) upsertEnv('ENQUIRY_NOTIFY', values.ENQUIRY_NOTIFY);

const deployed = capture('vercel', ['deploy', '--prod', '--yes', '--scope', scope, '--project', project]);
const urlMatch = deployed.match(/https:\/\/[a-zA-Z0-9.-]+\.vercel\.app/);
const url = values.SITE_URL || urlMatch?.[0];
if (!url) {
  console.error('Vercel deployment finished, but no production URL was found in the CLI output.');
  console.error(deployed);
  process.exit(1);
}

if (!values.SITE_URL) {
  upsertEnv('SITE_URL', url);
  const redeployed = capture('vercel', ['deploy', '--prod', '--yes', '--scope', scope, '--project', project]);
  console.log(redeployed);
}

console.log('Live website: ' + url);
console.log('Admin sign in: ' + url + '/admin');
console.log('Media origin: ' + mediaBaseUrl);
writeFileSync('.local-last-deployment.json', JSON.stringify({ url, table, mediaBaseUrl, roleArn, profile, region, verifiedAt: new Date().toISOString() }, null, 2));
