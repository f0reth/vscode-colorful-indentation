import { execSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import * as vscode from "vscode";

export interface BenchResult {
  label: string;
  median: number;
  avg: number;
  min: number;
  max: number;
  p95: number;
  iterations: number;
}

interface BenchEnv {
  timestamp: string;
  commit: string;
  vscode: string;
  electron: string;
  node: string;
  platform: string;
  cpu: string;
}

const PROJECT_ROOT = path.resolve(__dirname, "../../..");

/** Keeps the last return value reachable so the measured call cannot be optimized away. */
export let blackhole: unknown;

/** Nearest-rank percentile of an ascending-sorted array. */
function percentile(sorted: number[], p: number): number {
  return sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)];
}

export async function measure<T>(
  label: string,
  fn: () => T | Promise<T>,
  { iterations = 100, warmup = 10 } = {},
): Promise<BenchResult> {
  // Await only real promises: awaiting a sync result would add a microtask
  // tick to every sample.
  const times: number[] = [];
  for (let i = 0; i < warmup + iterations; i++) {
    const start = performance.now();
    const r = fn();
    blackhole = r instanceof Promise ? await r : r;
    if (i >= warmup) {
      times.push(performance.now() - start);
    }
  }

  times.sort((a, b) => a - b);
  const avg = times.reduce((s, v) => s + v, 0) / times.length;
  return {
    label,
    median: percentile(times, 0.5),
    avg,
    min: times[0],
    max: times[times.length - 1],
    p95: percentile(times, 0.95),
    iterations,
  };
}

function git(args: string): string {
  try {
    return execSync(`git ${args}`, { cwd: PROJECT_ROOT, encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

function collectEnv(): BenchEnv {
  const commit = git("rev-parse --short HEAD") || "unknown";
  const dirty = git("status --porcelain") === "" ? "" : "-dirty";
  return {
    timestamp: new Date().toISOString(),
    commit: `${commit}${dirty}`,
    vscode: vscode.version,
    electron: process.versions["electron"] ?? "unknown",
    node: process.versions.node,
    platform: `${os.platform()} ${os.release()} ${os.arch()}`,
    cpu: os.cpus()[0]?.model ?? "unknown",
  };
}

export function writeResults(results: BenchResult[]): void {
  const env = collectEnv();
  const COL = 56;
  const cols = ["median", "avg", "min", "max", "p95"] as const;

  console.log("\n=== Benchmark Results (ms) ===");
  console.log(
    `commit ${env.commit} | VS Code ${env.vscode} | Node ${env.node} | ${env.platform} | ${env.cpu}`,
  );
  console.log(
    `${"Label".padEnd(COL)}${cols.map((c) => c.padStart(10)).join("")}${"iters".padStart(7)}`,
  );
  console.log("-".repeat(COL + 57));
  for (const r of results) {
    console.log(
      `${r.label.padEnd(COL)}${cols.map((c) => r[c].toFixed(3).padStart(10)).join("")}${String(r.iterations).padStart(7)}`,
    );
  }

  const outDir = path.join(PROJECT_ROOT, "bench-results");
  fs.mkdirSync(outDir, { recursive: true });
  const stamp = env.timestamp.replace(/:/g, "-").replace(/\..+/, "");
  const outPath = path.join(outDir, `${stamp}.json`);
  fs.writeFileSync(outPath, JSON.stringify({ env, results }, null, 2));
  console.log(`\n[bench] Results saved to ${outPath}`);
}
