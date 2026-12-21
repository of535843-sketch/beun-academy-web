import { describe, expect, it } from 'vitest';
import { evaluateRelease } from '../../src/utils/github-release';

const asset = {
  name: 'academy-1.2.3-win-x64.exe',
  size: 20,
  digest: `sha256:${'a'.repeat(64)}`,
  browser_download_url:
    'https://github.com/yusufaliaskin/BEUNACADEMY/releases/download/v1.2.3/academy-1.2.3-win-x64.exe',
};
const release = {
  tag_name: 'v1.2.3',
  draft: false,
  prerelease: false,
  published_at: '2026-01-01T00:00:00Z',
  assets: [asset],
};
const rule = {
  platform: 'windows' as const,
  architecture: 'x64',
  name: asset.name,
  tag: release.tag_name,
  version: '1.2.3',
  sha256: 'a'.repeat(64),
  approved: true,
  signatureVerified: true,
};
describe('public release evaluation', () => {
  it('requires explicit exact owner approval and verified metadata', () => {
    expect(evaluateRelease(release, rule).eligible).toBe(true);
    expect(evaluateRelease(release, { ...rule, approved: false }).eligible).toBe(false);
    expect(evaluateRelease(release, { ...rule, signatureVerified: false }).eligible).toBe(false);
  });
  it('rejects drafts, prereleases, duplicates, mismatched digest and wrong platform', () => {
    expect(evaluateRelease({ ...release, draft: true }, rule).eligible).toBe(false);
    expect(evaluateRelease({ ...release, prerelease: true }, rule).eligible).toBe(false);
    expect(evaluateRelease({ ...release, assets: [asset, asset] }, rule).eligible).toBe(false);
    expect(evaluateRelease(release, { ...rule, sha256: 'b'.repeat(64) }).eligible).toBe(false);
    expect(evaluateRelease(release, { ...rule, platform: 'android' }).eligible).toBe(false);
  });
});

it('fails closed on rate limits and network errors', async () => {
  const { fetchLatestRelease } = await import('../../src/utils/github-release');
  expect((await fetchLatestRelease(async () => new Response('', { status: 403 }))).reason).toBe(
    'HTTP 403',
  );
  expect(
    (
      await fetchLatestRelease(async () => {
        throw new Error('offline');
      })
    ).release,
  ).toBeNull();
});

it('rejects malformed and hostile release data', () => {
  expect(evaluateRelease({ ...release, assets: null } as never, rule).eligible).toBe(false);
  expect(
    evaluateRelease({ ...release, assets: [{ ...asset, digest: 3 }] } as never, rule).eligible,
  ).toBe(false);
  expect(
    evaluateRelease({ ...release, assets: [{ ...asset, size: Number.POSITIVE_INFINITY }] }, rule)
      .eligible,
  ).toBe(false);
  expect(
    evaluateRelease(
      {
        ...release,
        assets: [
          {
            ...asset,
            browser_download_url: asset.browser_download_url.replace(
              'github.com',
              'github.com:444',
            ),
          },
        ],
      },
      rule,
    ).eligible,
  ).toBe(false);
  const rc = evaluateRelease(
    { ...release, tag_name: 'v1.2.3-rc1' },
    { ...rule, tag: 'v1.2.3-rc1' },
  );
  expect(rc.eligible ? '' : rc.reason).toBe('Non-stable tag');
  expect(evaluateRelease({ ...release, assets: [] }, rule).eligible).toBe(false);
});
it('returns unavailable for 404, 429 and invalid JSON', async () => {
  const { fetchLatestRelease } = await import('../../src/utils/github-release');
  for (const status of [404, 429])
    expect((await fetchLatestRelease(async () => new Response('', { status }))).release).toBeNull();
  expect((await fetchLatestRelease(async () => new Response('not json'))).release).toBeNull();
});

it('reports review-only candidates without enabling downloads', async () => {
  const { describeReleaseCandidates } = await import('../../src/utils/github-release');
  expect(describeReleaseCandidates(null, [rule]).status).toBe('inactive');
  expect(describeReleaseCandidates(release, []).status).toBe('inactive');
  expect(describeReleaseCandidates(release, [rule]).candidates[0].status).toBe('review-required');
});
