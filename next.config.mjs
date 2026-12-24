export default {
  // The profile files are read from disk, so hosted functions need them packed alongside.
  outputFileTracingIncludes: { '/*': ['./data/**/*'] },
};
