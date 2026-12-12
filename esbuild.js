const esbuild = require("esbuild");

const bench = process.argv.includes("--bench");
// Benchmarks measure the same minified output that ships to users.
const production = process.argv.includes("--production") || bench;
const test = process.argv.includes("--test");
const watch = process.argv.includes("--watch");

/**
 * @type {import('esbuild').Plugin}
 */
const esbuildProblemMatcherPlugin = {
  name: "esbuild-problem-matcher",

  setup(build) {
    build.onStart(() => {
      console.log("[watch] build started");
    });
    build.onEnd((result) => {
      result.errors.forEach(({ text, location }) => {
        console.error(`✘ [ERROR] ${text}`);
        console.error(`    ${location.file}:${location.line}:${location.column}:`);
      });
      console.log("[watch] build finished");
    });
  },
};

/** @type {import('esbuild').BuildOptions} */
const base = {
  bundle: true,
  format: "cjs",
  platform: "node",
  external: ["vscode"],
  logLevel: "silent",
  plugins: [esbuildProblemMatcherPlugin],
};

/** @type {import('esbuild').BuildOptions} */
const extension = {
  ...base,
  entryPoints: ["src/extension.ts"],
  outfile: "dist/extension.js",
  minify: production,
  sourcemap: !production,
  sourcesContent: false,
};

/** @type {import('esbuild').BuildOptions} */
const benchRunner = {
  ...base,
  entryPoints: ["src/test/bench/runner.ts"],
  outfile: "dist/test/bench/runner.js",
  minify: true,
  sourcemap: true,
};

/** @type {import('esbuild').BuildOptions} */
const tests = {
  ...base,
  entryPoints: ["src/test/unit/**/*.test.ts", "src/test/integration/**/*.test.ts"],
  outdir: "dist/test",
  outbase: "src/test",
  sourcemap: true,
};

/**
 * --test builds only the tests (the extension is built by "compile", and
 * "watch" already watches it); --bench also builds the extension, since the
 * benchmark has to run against the production bundle.
 */
function targets() {
  if (test) {
    return [tests];
  }
  return bench ? [extension, benchRunner] : [extension];
}

async function build(options) {
  const ctx = await esbuild.context(options);
  if (watch) {
    await ctx.watch();
  } else {
    await ctx.rebuild();
    await ctx.dispose();
  }
}

Promise.all(targets().map(build)).catch((e) => {
  console.error(e);
  process.exit(1);
});
