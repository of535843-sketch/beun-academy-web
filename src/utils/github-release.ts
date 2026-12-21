export interface OwnerReleaseRule {
  platform: 'android' | 'windows';
  architecture: string;
  name: string;
  tag: string;
  version: string;
  sha256: string;
  approved: boolean;
  signatureVerified: boolean;
}

type Asset = {
  id?: number;
  name?: string;
  size?: number;
  digest?: string;
  browser_download_url?: string;
};
type Release = {
  tag_name?: string;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string;
  assets?: Asset[];
};

/** A candidate is never an activated download: byte and signature checks remain separate. */
export function evaluateRelease(release: Release | null, rule: OwnerReleaseRule) {
  const fail = (reason: string) => ({ eligible: false as const, reason });
  if (
    !release ||
    release.draft !== false ||
    release.prerelease !== false ||
    release.tag_name !== rule.tag ||
    typeof release.published_at !== 'string' ||
    !Number.isFinite(Date.parse(release.published_at))
  )
    return fail('No matching stable release');
  if (
    typeof rule.tag !== 'string' ||
    /(?:^|[._-])(alpha|beta|rc|pre|preview)(?:[._0-9-]|$)/i.test(rule.tag)
  )
    return fail('Non-stable tag');
  if (
    rule.approved !== true ||
    rule.signatureVerified !== true ||
    !rule.architecture ||
    !rule.version ||
    !/^[a-f0-9]{64}$/i.test(rule.sha256)
  )
    return fail('Owner evidence incomplete');
  if (
    !new RegExp(rule.platform === 'android' ? '\\.apk$' : '\\.(exe|msi|msix)$', 'i').test(rule.name)
  )
    return fail('Wrong platform');
  if (!Array.isArray(release.assets)) return fail('Invalid asset list');
  const matches = release.assets.filter(
    (asset) => asset && typeof asset === 'object' && asset.name === rule.name,
  );
  if (matches.length !== 1) return fail('Missing or ambiguous asset');
  const asset = matches[0];
  if (
    !Number.isSafeInteger(asset.size) ||
    !asset.size ||
    asset.size <= 0 ||
    asset.size > 500_000_000 ||
    typeof asset.digest !== 'string' ||
    asset.digest.toLowerCase() !== `sha256:${rule.sha256.toLowerCase()}`
  )
    return fail('Asset digest or size missing');
  try {
    const url = new URL(asset.browser_download_url ?? '');
    const expected = `/yusufaliaskin/BEUNACADEMY/releases/download/${encodeURIComponent(rule.tag)}/${encodeURIComponent(rule.name)}`;
    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'github.com' ||
      url.port ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== expected
    )
      return fail('Unexpected asset URL');
  } catch {
    return fail('Invalid asset URL');
  }
  return { eligible: true as const, asset, release, architecture: rule.architecture };
}

export const RELEASE_ENDPOINT =
  'https://api.github.com/repos/yusufaliaskin/BEUNACADEMY/releases/latest';
/** Read-only fetch; failures remain unavailable and never change local download data. */
export async function fetchLatestRelease(
  fetcher: typeof fetch = fetch,
): Promise<{ release: Release | null; reason: string }> {
  try {
    const response = await fetcher(RELEASE_ENDPOINT, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return { release: null, reason: `HTTP ${response.status}` };
    const value: unknown = await response.json();
    if (!value || typeof value !== 'object' || Array.isArray(value))
      return { release: null, reason: 'Invalid response' };
    return { release: value as Release, reason: 'ok' };
  } catch {
    return { release: null, reason: 'Network error or timeout' };
  }
}

/** Review-only report; this does not write or activate download metadata. */
export function describeReleaseCandidates(
  release: Release | null,
  rules: readonly OwnerReleaseRule[],
) {
  if (!release)
    return { status: 'inactive', reason: 'No accessible latest release', candidates: [] };
  if (rules.length === 0)
    return { status: 'inactive', reason: 'No owner-approved asset rules', candidates: [] };
  const candidates = rules.map((rule) => {
    const result = evaluateRelease(release, rule);
    if (!result.eligible)
      return { platform: rule.platform, status: 'inactive', reason: result.reason };
    return {
      platform: rule.platform,
      status: 'review-required',
      tag: rule.tag,
      releaseNotesUrl:
        'https://github.com/yusufaliaskin/BEUNACADEMY/releases/tag/' + encodeURIComponent(rule.tag),
      version: rule.version,
      architecture: rule.architecture,
      date: result.release.published_at,
      assetId: result.asset.id,
      name: result.asset.name,
      size: result.asset.size,
      sha256: rule.sha256,
    };
  });
  return {
    status: 'review-only',
    reason: 'Bytes and signature require independent verification',
    candidates,
  };
}
