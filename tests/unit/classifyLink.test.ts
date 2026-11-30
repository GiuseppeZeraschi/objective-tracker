import { describe, expect, it } from 'vitest';
import { classifyLink } from '@/lib/classifyLink';

// Source of truth: specs/001-objective-tracker/contracts/ui-routes.md › classifyLink table
describe('classifyLink', () => {
  it.each([
    ['https://acme.atlassian.net/browse/ECOM-1234', 'jira', 'ECOM-1234'],
    [
      'https://acme.atlassian.net/jira/software/projects/ECOM/boards/1?selectedIssue=ECOM-77',
      'jira',
      'ECOM-77',
    ],
    ['https://jira.internal.example.com/browse/OPS-9', 'jira', 'OPS-9'],
    ['https://bitbucket.org/acme/web-app/pull-requests/482', 'bitbucket_pr', 'web-app PR #482'],
    [
      'https://bitbucket.org/acme/web-app/pull-requests/482/diff',
      'bitbucket_pr',
      'web-app PR #482',
    ],
    [
      'https://git.example.com/projects/WEB/repos/web-app/pull-requests/15/overview',
      'bitbucket_pr',
      'web-app PR #15',
    ],
    ['https://www.figma.com/file/abc', 'link', 'www.figma.com'],
  ] as const)('%s → %s (%s)', (input, kind, reference) => {
    const result = classifyLink(input);
    expect(result).toMatchObject({ ok: true, kind, reference });
  });

  it('trims surrounding whitespace', () => {
    expect(classifyLink('  https://example.com  ')).toEqual({
      ok: true,
      kind: 'link',
      reference: 'example.com',
      url: 'https://example.com/',
    });
  });

  it('adds https:// when the scheme is missing', () => {
    expect(classifyLink('example.com/page')).toEqual({
      ok: true,
      kind: 'link',
      reference: 'example.com',
      url: 'https://example.com/page',
    });
  });

  it('rejects text that is not a URL', () => {
    expect(classifyLink('not a url')).toEqual({ ok: false, error: 'invalid-url' });
    expect(classifyLink('')).toEqual({ ok: false, error: 'invalid-url' });
  });

  it.each(['ftp://x.com/file', 'javascript:alert(1)', 'mailto:someone@example.com'])(
    'rejects unsupported scheme %s',
    (input) => {
      expect(classifyLink(input)).toEqual({ ok: false, error: 'unsupported-scheme' });
    },
  );

  it('keeps the original URL (normalised) for recognised links', () => {
    const result = classifyLink('https://acme.atlassian.net/browse/ECOM-1234');
    expect(result.ok && result.url).toBe('https://acme.atlassian.net/browse/ECOM-1234');
  });

  it('does not treat lowercase or malformed keys as Jira issues', () => {
    expect(classifyLink('https://example.com/browse/not-an-issue')).toMatchObject({ kind: 'link' });
  });
});
