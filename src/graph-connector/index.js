// Teamwork Graph connector: validates the admin-entered public GitHub
// repository, schedules a recurring full sync, and mirrors GitHub
// repositories/pull requests into Teamwork Graph.
// The connector never uses a GitHub token. Ingested records are
// workspace-visible by design (see the permissions declaration).
import { fetch as forgeFetch } from '@forge/api';
import { graph, types } from '@forge/teamwork-graph';
import { createGithubClient, parseRepositorySlug } from '../services/github.js';
import { SourceError, ERROR_CODES } from '../contracts/validate.js';
import { sanitizeForLog } from '../security/context.js';
import * as registry from './registry.js';
import {
  repoToObject,
  prToObject,
  diffDeletions,
  chunk,
  OBJECT_TYPE_REPOSITORY,
  OBJECT_TYPE_PULL_REQUEST,
} from './mapping.js';

// Forge blocks raw network access from app code: external requests must
// go through the `fetch` export from '@forge/api' so the declared
// egress allowlist (api.github.com) is honoured.
const github = createGithubClient((url, init) => forgeFetch(url, init));
const SYNC_INTERVAL = { value: 30, timeUnit: 'minutes' };
const FULL_SYNC_TASK_TYPE =
  types?.FORGE_TASK_TYPES?.ENTITY_INGESTION_FULL ?? 'entity_ingestion_full';

// Forge passes connector handler arguments directly as the first
// argument. Some platform versions additionally wrap them in `body`,
// so accept both shapes.
function unwrap(payload) {
  if (payload?.body && typeof payload.body === 'object') return payload.body;
  return payload ?? {};
}

export async function validateConnection(payload) {
  const ev = unwrap(payload);
  const parsed = parseRepositorySlug(ev?.configProperties?.repository);
  if (!parsed) {
    // Never throw: the platform expects a rejection object.
    return {
      success: false,
      reasonCode: types.CONNECTION_VALIDATION_REASON_CODES.INVALID_CONFIGURATION,
      message: 'Enter the repository as owner/name, for example octocat/hello-world.',
    };
  }
  try {
    await github.getRepo(parsed.slug);
  } catch (err) {
    return {
      success: false,
      reasonCode: types.CONNECTION_VALIDATION_REASON_CODES.INVALID_CREDENTIALS,
      message:
        err instanceof SourceError
          ? err.message
          : 'Could not verify the repository. Try again later.',
    };
  }
  return { success: true, message: 'Repository verified.' };
}

export async function onConnectionChange(payload) {
  const ev = unwrap(payload);
  const { action, connectionId } = ev;
  try {
    if (action === 'DELETED') {
      if (connectionId) await registry.removeConnection(connectionId);
      return { statusCode: 200 };
    }
    if (action !== 'CREATED' && action !== 'UPDATED') return { statusCode: 200 };

    const parsed = parseRepositorySlug(ev?.configProperties?.repository);
    if (!parsed || !connectionId) {
      console.error(
        'conduit connector: invalid connection configuration',
        sanitizeForLog({ action, connectionId }),
      );
      return { statusCode: 500 };
    }
    await github.getRepo(parsed.slug);
    await registry.upsertConnection(connectionId, {
      repository: parsed.slug,
      updatedAt: new Date().toISOString(),
    });
    console.log(
      'conduit connector: connection registered',
      sanitizeForLog({ connectionId, repository: parsed.slug }),
    );

    let taskId = await registry.getRootTaskId(connectionId);
    if (!taskId) {
      taskId =
        typeof globalThis.crypto?.randomUUID === 'function'
          ? globalThis.crypto.randomUUID()
          : `sync-${connectionId}`;
      await registry.setRootTaskId(connectionId, taskId);
    }
    const res = await graph.scheduleOrUpdateTask({
      connectionId,
      scheduleInterval: SYNC_INTERVAL,
      task: { taskType: FULL_SYNC_TASK_TYPE, taskId },
    });
    console.log(
      'conduit connector: recurring sync scheduled',
      sanitizeForLog({ connectionId, status: res?.status }),
    );
    if (!res || (res.status !== 'ACCEPTED' && res.status !== 'SUCCESS')) {
      console.error(
        'conduit connector: recurring sync was not accepted',
        sanitizeForLog({ connectionId, status: res?.status ?? 'UNKNOWN' }),
      );
      return { statusCode: 500 };
    }
    return { statusCode: 200 };
  } catch (err) {
    console.error(
      'conduit connector: connection change failed',
      sanitizeForLog({ action, connectionId, code: err?.code ?? 'UPSTREAM_ERROR' }),
    );
    return { statusCode: 500 };
  }
}

function failureReasonFor(err) {
  if (err instanceof SourceError) {
    if (err.code === ERROR_CODES.RATE_LIMITED) return 'RATE_LIMITED';
    if (err.code === ERROR_CODES.AUTH_REQUIRED) return 'UNAUTHORIZED';
    if (!err.retryable && /not found/i.test(err.message)) return 'ENTITY_NOT_FOUND';
    return err.retryable ? 'RETRYABLE_ERROR' : 'NON_RETRYABLE_ERROR';
  }
  return 'RETRYABLE_ERROR';
}

async function updateTaskStatus(payload, status, failureReason) {
  try {
    await graph.updateTaskStatus({
      scanId: payload.scanId,
      taskExecutionId: payload.taskExecutionId,
      status,
      task: { taskId: payload.taskId },
      connectionId: payload.connectionId,
      ...(failureReason ? { failureReason } : {}),
    });
  } catch (err) {
    console.error(
      'conduit connector: status update failed',
      sanitizeForLog({ code: err?.code ?? 'UPSTREAM_ERROR' }),
    );
  }
}

export async function taskRunner(payload) {
  const connectionId = payload?.connectionId;
  let ok = false;
  let failureReason = null;
  let detail = null;
  try {
    const reg = await registry.readRegistry();
    const fields = payload?.connectorFormFields ?? {};
    const slugRaw =
      fields.repository ??
      fields['repository-section']?.repository ??
      reg?.[connectionId]?.repository;
    const parsed = parseRepositorySlug(slugRaw);
    if (!parsed || !connectionId) {
      throw new SourceError(ERROR_CODES.SOURCE_UNAVAILABLE, {
        retryable: false,
        message: 'This connector is not configured with a GitHub repository.',
      });
    }

    const repo = await github.getRepo(parsed.slug);
    const prs = await github.listPulls(parsed.slug);
    const repoObj = repoToObject(repo);
    const prObjs = prs.map(prToObject);

    let rejectedCount = 0;
    for (const part of chunk([repoObj, ...prObjs], 100)) {
      const res = await graph.setObjects({ connectionId, objects: part });
      rejectedCount += res?.results?.rejected?.length ?? 0;
      if (!res?.success) {
        throw new SourceError(ERROR_CODES.UPSTREAM_ERROR, {
          retryable: true,
          message: 'Teamwork Graph rejected the sync payload.',
        });
      }
    }
    if (rejectedCount > 0) {
      throw new SourceError(ERROR_CODES.UPSTREAM_ERROR, {
        retryable: false,
        message: `${rejectedCount} object(s) failed Teamwork Graph validation.`,
      });
    }

    const currentByType = new Map();
    const remember = (externalId, objectType) => {
      if (!currentByType.has(objectType)) currentByType.set(objectType, new Set());
      currentByType.get(objectType).add(externalId);
    };
    remember(repoObj.id, OBJECT_TYPE_REPOSITORY);
    for (const o of prObjs) remember(o.id, OBJECT_TYPE_PULL_REQUEST);

    const previousByType = new Map();
    for (const entry of await registry.getObjectIds(connectionId)) {
      if (!entry?.externalId || !entry?.objectType) continue;
      if (!previousByType.has(entry.objectType)) previousByType.set(entry.objectType, []);
      previousByType.get(entry.objectType).push(entry.externalId);
    }
    for (const [objectType, prevIds] of previousByType) {
      const removed = diffDeletions(prevIds, [...(currentByType.get(objectType) ?? [])]);
      for (const part of chunk(removed, 100)) {
        const res = await graph.deleteObjectsByExternalId({ connectionId, objectType, externalIds: part });
        if (!res?.success) {
          throw new SourceError(ERROR_CODES.UPSTREAM_ERROR, {
            retryable: true,
            message: 'Teamwork Graph deletion failed.',
          });
        }
      }
    }

    await registry.setObjectIds(connectionId, [
      { externalId: repoObj.id, objectType: OBJECT_TYPE_REPOSITORY },
      ...prObjs.map((o) => ({ externalId: o.id, objectType: OBJECT_TYPE_PULL_REQUEST })),
    ]);
    ok = true;
  } catch (err) {
    failureReason = failureReasonFor(err);
    detail = err instanceof Error ? err.message : 'Sync failed.';
    console.error(
      'conduit connector: sync failed',
      sanitizeForLog({ connectionId, failureReason }),
    );
  }
  await updateTaskStatus(payload ?? {}, ok ? 'success' : 'failure', ok ? null : failureReason);
  return { success: ok, ...(detail && !ok ? { message: detail } : {}) };
}
