/* global AbortSignal, fetch */
import { createHash } from 'node:crypto';
const { createServer } = await import('vite');
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
});
const { downloads } = await server.ssrLoadModule('/src/data/downloads.ts');
const { OWNER_RELEASE_RULES } = await server.ssrLoadModule('/src/data/release-rules.ts');
const { fetchLatestRelease, evaluateRelease } = await server.ssrLoadModule(
  '/src/utils/github-release.ts',
);
const { validateDownload, ALLOWED_RELEASE_HOSTS } = await server.ssrLoadModule(
  '/src/utils/validate-download.ts',
);
await server.close();
const hosts = new Set(ALLOWED_RELEASE_HOSTS);
let latestRelease;
for (const release of Object.values(downloads)) {
  if (release.status !== 'available') continue;
  const rules = OWNER_RELEASE_RULES.filter(
    (item) =>
      item.platform === release.platform &&
      item.name === release.fileName &&
      item.sha256 === release.sha256 &&
      item.architecture === release.architecture &&
      item.version === release.version,
  );
  if (rules.length !== 1) throw new Error('Exact per-asset owner approval required');
  latestRelease ??= await fetchLatestRelease();
  const candidate = evaluateRelease(latestRelease.release, rules[0]);
  if (
    !candidate.eligible ||
    candidate.asset.browser_download_url !== release.downloadUrl ||
    candidate.asset.size !== release.fileSizeBytes ||
    candidate.release.published_at.slice(0, 10) !== release.publishedAt
  )
    throw new Error('Approved GitHub release metadata does not match');
  const validation = validateDownload(release);
  if (!validation.valid)
    throw new Error('Invalid release metadata: ' + validation.errors.join('; '));
  if (
    process.env.RELEASE_OWNER_APPROVED !== 'true' ||
    release.signatureStatus !== 'signed' ||
    release.releaseChannel !== 'stable'
  ) {
    throw new Error(
      `${release.platform}: stable, signed and owner-approved attestations are required`,
    );
  }
  if (
    !release.version ||
    !release.fileName ||
    !Number.isSafeInteger(release.fileSizeBytes) ||
    release.fileSizeBytes <= 0 ||
    release.fileSizeBytes > 500_000_000 ||
    !/^[a-f0-9]{64}$/i.test(release.sha256 ?? '')
  ) {
    throw new Error(
      `${release.platform}: valid version, file name, size (maximum 500 MB), and SHA-256 are required`,
    );
  }
  let url = new URL(release.downloadUrl);
  let response;
  const signal = AbortSignal.timeout(60_000);
  for (let redirects = 0; redirects <= 5; redirects++) {
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !hosts.has(url.hostname) ||
      url.port
    )
      throw new Error('Release URL host is not approved');
    if (
      redirects === 0 &&
      (url.search || url.hash || !url.pathname.endsWith('/' + encodeURIComponent(release.fileName)))
    )
      throw new Error('Release URL must identify the declared file without query or fragment');
    response = await fetch(url, { redirect: 'manual', signal });
    if (response.status >= 300 && response.status < 400) {
      if (redirects === 5 || !response.headers.get('location'))
        throw new Error('Invalid or excessive redirects');
      url = new URL(response.headers.get('location'), url);
      continue;
    }
    break;
  }
  if (!response?.ok || !response.body)
    throw new Error(`Release URL returned HTTP ${response?.status}`);
  const hash = createHash('sha256');
  let count = 0;
  for await (const chunk of response.body) {
    count += chunk.length;
    if (count > release.fileSizeBytes) throw new Error('Release exceeds declared size');
    hash.update(chunk);
  }
  if (count !== release.fileSizeBytes || hash.digest('hex') !== release.sha256.toLowerCase())
    throw new Error('Downloaded release does not match size and SHA-256');
  console.log(
    `${release.platform}: remote bytes verified; signature and owner approval are attestations.`,
  );
}
