// Pure GitHub -> Teamwork Graph object mapping. Kept free of Forge SDK
// imports so it can be unit tested directly.
// Object shapes follow the current Teamwork Graph connector reference
// for atlassian:repository and atlassian:pull-request.
import { extractIssueKeys } from '../services/github.js';
import { capText } from '../services/evidence.js';

export const OBJECT_TYPE_REPOSITORY = 'atlassian:repository';
export const OBJECT_TYPE_PULL_REQUEST = 'atlassian:pull-request';

function updateSequenceNumber(iso) {
  const t = Date.parse(iso ?? '');
  return Number.isFinite(t) ? Math.max(1, Math.floor(t / 1000)) : 1;
}

function workspacePermissions() {
  return [{ accessControls: [{ principals: [{ type: 'ATLASSIAN_WORKSPACE' }] }] }];
}

export function repositoryObjectId(repo) {
  return `github:${repo.full_name}`;
}

export function pullRequestObjectId(pr) {
  return `github:${pr.base.repo.full_name}#${pr.number}`;
}

export function repoToObject(repo) {
  const extension = { name: repo.name };
  if (repo.fork && typeof repo.parent?.full_name === 'string') {
    extension.forkOf = repo.parent.full_name;
  }
  const obj = {
    schemaVersion: '2.0',
    id: repositoryObjectId(repo),
    updateSequenceNumber: updateSequenceNumber(repo.updated_at),
    displayName: repo.full_name,
    url: repo.html_url,
    createdAt: repo.created_at,
    lastUpdatedAt: repo.updated_at,
    permissions: workspacePermissions(),
    [OBJECT_TYPE_REPOSITORY]: extension,
  };
  if (typeof repo.description === 'string' && repo.description.trim()) {
    obj.description = repo.description.trim().slice(0, 1000);
  }
  return obj;
}

function prStatus(pr) {
  if (pr.draft) return 'draft';
  if (pr.merged_at) return 'merged';
  if (pr.state === 'open') return 'open';
  if (pr.state === 'closed') return 'declined';
  return 'unknown';
}

export function prToObject(pr) {
  const reviewers = (Array.isArray(pr.requested_reviewers) ? pr.requested_reviewers : [])
    .slice(0, 10)
    .map((u) => {
      const reviewer = { externalId: u.login };
      if (typeof u.avatar_url === 'string' && u.avatar_url) reviewer.avatar = u.avatar_url;
      return reviewer;
    });

  const extension = {
    title: typeof pr.title === 'string' ? pr.title.slice(0, 300) : undefined,
    displayId: `#${pr.number}`,
    status: prStatus(pr),
    sourceBranch: pr.head.ref,
    destinationBranch: pr.base.ref,
    reviewers,
  };
  if (typeof pr.comments === 'number') extension.commentCount = pr.comments;
  if (typeof pr.user?.login === 'string') extension.author = { externalId: pr.user.login };

  const obj = {
    schemaVersion: '2.0',
    id: pullRequestObjectId(pr),
    updateSequenceNumber: updateSequenceNumber(pr.updated_at),
    displayName: (typeof pr.title === 'string' && pr.title ? pr.title : `#${pr.number}`).slice(0, 300),
    url: pr.html_url,
    createdAt: pr.created_at,
    lastUpdatedAt: pr.updated_at,
    containerKey: {
      type: OBJECT_TYPE_REPOSITORY,
      value: { repositoryId: repositoryObjectId(pr.base.repo) },
    },
    permissions: workspacePermissions(),
    [OBJECT_TYPE_PULL_REQUEST]: extension,
  };

  const description = capText(typeof pr.body === 'string' ? pr.body : undefined);
  if (description) obj.description = description;

  const keys = extractIssueKeys(pr.title, pr.body, pr.head?.ref);
  if (keys.length > 0) {
    // `associations` is an object with a `set` array, not a bare array.
    obj.associations = {
      lastUpdatedAt: pr.updated_at,
      set: [{ associationType: 'issueIdOrKeys', values: keys }],
    };
  }
  return obj;
}

export function diffDeletions(previousIds, currentIds) {
  const current = new Set(currentIds ?? []);
  return (previousIds ?? []).filter((id) => !current.has(id));
}

export function chunk(list, size = 100) {
  const out = [];
  const arr = Array.isArray(list) ? list : [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
