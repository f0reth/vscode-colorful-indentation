import { runDecorationsBench } from "./bench-decorations";
import { runEditorBench } from "./bench-editor";
import { type BenchResult, writeResults } from "./utils";

suite("Benchmarks", function () {
  this.timeout(120000);

  const results: BenchResult[] = [];

  test("computeDecorations", async () => {
    results.push(...(await runDecorationsBench()));
  });
  test("editor update", async () => {
    results.push(...(await runEditorBench()));
  });

  suiteTeardown(() => {
    if (results.length > 0) {
      writeResults(results);
    }
  });
});
