// KVS-backed connector state: connection registry, recurring root task
// ids, and the last synced object ids (used for mirror deletions).
import { kvs } from '@forge/kvs';

const REGISTRY_KEY = 'connector:registry';
const rootTaskKey = (connectionId) => `twg:root-task:${connectionId}`;
const objectIdsKey = (connectionId) => `twg:object-ids:${connectionId}`;

export async function readRegistry() {
  try {
    const value = await kvs.get(REGISTRY_KEY);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

export async function upsertConnection(connectionId, entry) {
  const reg = await readRegistry();
  reg[connectionId] = entry;
  await kvs.set(REGISTRY_KEY, reg);
}

export async function removeConnection(connectionId) {
  const reg = await readRegistry();
  delete reg[connectionId];
  await kvs.set(REGISTRY_KEY, reg);
  await kvs.delete(rootTaskKey(connectionId));
  await kvs.delete(objectIdsKey(connectionId));
}

export async function getRootTaskId(connectionId) {
  try {
    const value = await kvs.get(rootTaskKey(connectionId));
    return typeof value === 'string' && value ? value : null;
  } catch {
    return null;
  }
}

export async function setRootTaskId(connectionId, taskId) {
  await kvs.set(rootTaskKey(connectionId), taskId);
}

export async function getObjectIds(connectionId) {
  try {
    const value = await kvs.get(objectIdsKey(connectionId));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export async function setObjectIds(connectionId, entries) {
  await kvs.set(objectIdsKey(connectionId), entries);
}

export function configuredRepositories(reg) {
  if (!reg || typeof reg !== 'object') return [];
  return Object.values(reg)
    .map((e) => e?.repository)
    .filter((r) => typeof r === 'string' && r.length > 0);
}
