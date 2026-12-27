import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand, UpdateCommand, DeleteCommand, type QueryCommandOutput }  from '@aws-sdk/lib-dynamodb';
import { awsCredentialsProvider } from '@vercel/oidc-aws-credentials-provider';
import { mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises';
import path from 'node:path';
import { cleanSiteContent, defaultSite, projects as defaults, type Project, type SiteContent } from './content';
import { mediaUrl } from './media';
type Row = { pk: string; sk: string; [key: string]: unknown };
const table = process.env.DYNAMODB_TABLE;
const region = process.env.DYNAMODB_REGION || 'eu-west-1';
const roleArn = process.env.AWS_ROLE_ARN;
const client = DynamoDBDocumentClient.from(new DynamoDBClient(roleArn ? { region, credentials: awsCredentialsProvider({ roleArn }) } : { region }));
const file = path.join(process.cwd(), '.local', 'data.json');
let queue: Promise<unknown> = Promise.resolve();
async function local<T>(fn: (rows: Row[]) => T): Promise<T> {
  if (process.env.NODE_ENV === 'production' && !process.env.ALLOW_LOCAL_DATA) throw new Error('DYNAMODB_TABLE is required in production');
  const job = queue.then(async () => {
    let rows: Row[];
    try { rows = JSON.parse(await readFile(file, 'utf8')); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; rows = []; }
    const result = fn(rows);
    await mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`;
    await writeFile(tmp, JSON.stringify(rows));
    try { await rename(tmp, file); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST' || (error as NodeJS.ErrnoException).code === 'EPERM') {
        await unlink(file).catch(() => undefined);
        await rename(tmp, file);
      } else throw error;
    }
    return result;
  });
  queue = job.catch(() => undefined); return job;
}
export async function list(pk: string): Promise<Row[]> {
  if (!table) return local(rows => rows.filter(r => r.pk === pk));
  const result: Row[] = []; let cursor: Record<string, unknown> | undefined;
  do { const page: QueryCommandOutput = await client.send(new QueryCommand({ TableName: table, KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': pk }, ExclusiveStartKey: cursor })); result.push(...(page.Items as Row[] || [])); cursor = page.LastEvaluatedKey; } while (cursor);
  return result;
}
export async function put(pk: string, sk: string, data: Record<string, unknown>) {
  const row = { ...data, pk, sk };
  if (table) { await client.send(new PutCommand({ TableName: table, Item: row })); return; }
  await local(rows => { const i = rows.findIndex(r => r.pk === pk && r.sk === sk); if (i < 0) rows.push(row); else rows[i] = row; });
}
export async function remove(pk: string, sk: string) {
  if (table) { await client.send(new DeleteCommand({ TableName: table, Key: { pk, sk } })); return; }
  await local(rows => { const i = rows.findIndex(r => r.pk === pk && r.sk === sk); if (i >= 0) rows.splice(i, 1); });
}
export async function increment(pk: string, sk: string, ttl?: number) {
  if (table) {
    const r = await client.send(new UpdateCommand({ TableName: table, Key: { pk, sk }, UpdateExpression: 'SET #ttl = :ttl ADD #count :one', ExpressionAttributeNames: { '#ttl': 'ttl', '#count': 'count' }, ExpressionAttributeValues: { ':ttl': ttl || Math.floor(Date.now() / 1000) + 400 * 86400, ':one': 1 }, ReturnValues: 'UPDATED_NEW' }));
    return Number(r.Attributes?.count || 0);
  }
  return local(rows => { const now = Date.now() / 1000; for (let i = rows.length - 1; i >= 0; i--) if (Number(rows[i].ttl) < now) rows.splice(i, 1); let row = rows.find(r => r.pk === pk && r.sk === sk); if (!row) { row = { pk, sk, count: 0, ttl: ttl || now + 400 * 86400 }; rows.push(row); } row.count = Number(row.count) + 1; return Number(row.count); });
}
export async function incrementKept(pk: string, sk: string) {
  if (table) {
    const r = await client.send(new UpdateCommand({ TableName: table, Key: { pk, sk }, UpdateExpression: 'ADD #count :one REMOVE #ttl', ExpressionAttributeNames: { '#count': 'count', '#ttl': 'ttl' }, ExpressionAttributeValues: { ':one': 1 }, ReturnValues: 'UPDATED_NEW' }));
    return Number(r.Attributes?.count || 0);
  }
  return local(rows => {
    let row = rows.find(r => r.pk === pk && r.sk === sk);
    if (!row) { row = { pk, sk, count: 0 }; rows.push(row); }
    delete row.ttl;
    row.count = Number(row.count) + 1;
    return Number(row.count);
  });
}
export async function keepVisitCounts() {
  const rows = await list('VISITS');
  for (const row of rows) {
    if (row.ttl === undefined) continue;
    const { pk: _pk, sk, ttl: _ttl, ...fields } = row;
    await put('VISITS', String(sk), fields);
  }
}
export async function nextSequence(pk: string, sk: string) {
  if (table) {
    const r = await client.send(new UpdateCommand({ TableName: table, Key: { pk, sk }, UpdateExpression: 'ADD #count :one', ExpressionAttributeNames: { '#count': 'count' }, ExpressionAttributeValues: { ':one': 1 }, ReturnValues: 'UPDATED_NEW' }));
    return Number(r.Attributes?.count || 0);
  }
  return local(rows => {
    let row = rows.find(r => r.pk === pk && r.sk === sk);
    if (!row) { row = { pk, sk, count: 0 }; rows.push(row); }
    row.count = Number(row.count) + 1;
    return Number(row.count);
  });
}
function presentProject(project: Project, index: number): Project {
  const images = (project.images?.length ? project.images : [project.image]).map(mediaUrl);
  return { ...project, image: mediaUrl(project.image), images, sortOrder: project.sortOrder ?? index, hidden: Boolean(project.hidden) };
}
export async function getProjects(options?: { admin?: boolean }): Promise<Project[]> {
  const custom = await list('PROJECT');
  const merged = new Map(defaults.map((project, index) => [project.id, presentProject(project, index)]));
  for (const row of custom) {
    if (row.deleted) { merged.delete(String(row.id)); continue; }
    merged.set(String(row.id), presentProject(row as unknown as Project, merged.size));
  }
  return [...merged.values()]
    .filter(project => options?.admin || !project.hidden)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.title.localeCompare(b.title));
}
export async function getStoredProject(id: string): Promise<Project | undefined> {
  const row = (await list('PROJECT')).find(item => item.sk === id);
  if (row?.deleted) return undefined;
  if (row) return row as unknown as Project;
  return defaults.find(project => project.id === id);
}
export async function getSiteContent(): Promise<SiteContent> {
  const rows = await list('CONTENT');
  const stored = rows.find(row => row.sk === 'site');
  if (!stored) return cleanSiteContent(defaultSite);
  const { pk: _pk, sk: _sk, ...fields } = stored;
  return cleanSiteContent({ ...defaultSite, ...fields, services: Array.isArray(stored.services) ? stored.services as SiteContent['services'] : defaultSite.services });
}
export async function getAuthHash() {
  const rows = await list('AUTH');
  const stored = rows.find(row => row.sk === 'admin');
  return typeof stored?.passwordHash === 'string' ? stored.passwordHash : '';
}
