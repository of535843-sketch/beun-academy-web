const { createServer } = await import('vite');
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
});
try {
  const { fetchLatestRelease, describeReleaseCandidates } = await server.ssrLoadModule(
    '/src/utils/github-release.ts',
  );
  const { OWNER_RELEASE_RULES } = await server.ssrLoadModule('/src/data/release-rules.ts');
  const result = await fetchLatestRelease();
  console.log(
    JSON.stringify(
      {
        fetchStatus: result.reason,
        ...describeReleaseCandidates(result.release, OWNER_RELEASE_RULES),
      },
      null,
      2,
    ),
  );
} finally {
  await server.close();
}
