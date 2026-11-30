/**
 * Recognises Jira issues and Bitbucket pull requests from a pasted link (FR-008, FR-009).
 * Contract and examples: specs/001-objective-tracker/contracts/ui-routes.md › classifyLink.
 * Pure function: no network calls; Jira/Bitbucket APIs are out of scope.
 */

export type LinkKind = 'jira' | 'bitbucket_pr' | 'link';

export type LinkClassification =
  | { ok: true; kind: LinkKind; reference: string; url: string }
  | { ok: false; error: 'invalid-url' | 'unsupported-scheme' };

const JIRA_KEY = /^[A-Z][A-Z0-9_]+-\d+$/;
const JIRA_BROWSE_PATH = /\/browse\/([A-Z][A-Z0-9_]+-\d+)(?:\/|$)/;
const BITBUCKET_CLOUD_PATH = /^\/[^/]+\/([^/]+)\/pull-requests\/(\d+)(?:\/|$)/;
const BITBUCKET_SERVER_PATH =
  /\/(?:projects|users)\/[^/]+\/repos\/([^/]+)\/pull-requests\/(\d+)(?:\/|$)/;
// A real scheme: letters before ":" with no dot (so "example.com:8080/x" is treated as scheme-less)
const HAS_SCHEME = /^[a-z][a-z0-9+-]*:/i;

function parse(input: string): URL | 'invalid-url' | 'unsupported-scheme' {
  const trimmed = input.trim();
  if (!trimmed) return 'invalid-url';

  if (HAS_SCHEME.test(trimmed)) {
    let url: URL;
    try {
      url = new URL(trimmed);
    } catch {
      return 'invalid-url';
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'unsupported-scheme';
    if (!url.hostname) return 'invalid-url';
    return url;
  }

  try {
    const url = new URL(`https://${trimmed}`);
    // Require something that looks like a host name, otherwise plain words would become "links"
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return 'invalid-url';
    return url;
  } catch {
    return 'invalid-url';
  }
}

export function classifyLink(input: string): LinkClassification {
  const parsed = parse(input);
  if (typeof parsed === 'string') return { ok: false, error: parsed };

  const url = parsed.href;
  const path = parsed.pathname;

  const browse = JIRA_BROWSE_PATH.exec(path);
  if (browse?.[1]) return { ok: true, kind: 'jira', reference: browse[1], url };

  const selected = parsed.searchParams.get('selectedIssue');
  if (selected && JIRA_KEY.test(selected))
    return { ok: true, kind: 'jira', reference: selected, url };

  if (parsed.hostname === 'bitbucket.org' || parsed.hostname === 'www.bitbucket.org') {
    const cloud = BITBUCKET_CLOUD_PATH.exec(path);
    if (cloud?.[1] && cloud[2]) {
      return { ok: true, kind: 'bitbucket_pr', reference: `${cloud[1]} PR #${cloud[2]}`, url };
    }
  }

  const server = BITBUCKET_SERVER_PATH.exec(path);
  if (server?.[1] && server[2]) {
    return { ok: true, kind: 'bitbucket_pr', reference: `${server[1]} PR #${server[2]}`, url };
  }

  return { ok: true, kind: 'link', reference: parsed.hostname, url };
}

export const LINK_KIND_LABELS: Record<LinkKind, string> = {
  jira: 'Jira ticket',
  bitbucket_pr: 'Pull request',
  link: 'Link',
};
