import { parseArgs } from "util";
import { runPipeline } from "@/pipeline/runner";

import { occupationTransformer } from "@/transformers/occupation";
import { taxonomyTransformer } from "@/transformers/taxonomy";
import { workActivityTransformer } from "@/transformers/workActivity";
import { interestTransformer } from "@/transformers/interest";
import { refTransformer } from "@/transformers/ref";

// ...
  const transformerMap: Record<string, any> = {
    occupation: occupationTransformer,
    taxonomy: taxonomyTransformer,
    workactivity: workActivityTransformer,
    tree: workActivityTransformer,
    interest: interestTransformer,
    ref: refTransformer,
  };

async function main() {
  const { values } = parseArgs({
    args: Bun.argv.slice(2),
    options: {
      "data-dir": { type: "string", default: "./data/onet/30.3" },
      "output-dir": { type: "string" },
      "dry-run": { type: "boolean", default: false },
      type: { type: "string", default: "workActivity" }, // "occupation" | "taxonomy" | "workActivity"
      limit: { type: "string" },
      help: { type: "boolean", short: "h", default: false },
    },
    strict: true,
    allowPositionals: true,
  });

  if (values.help) {
    console.log(`
Usage: bun run src/index.ts [options]

Options:
  --data-dir <path>   入力データディレクトリパス (デフォルト: ./data/onet/30.3)
  --output-dir <path> 出力先ディレクトリパス
  --type <type>       実行対象: 'occupation' | 'taxonomy' | 'workActivity' (デフォルト: workActivity)
  --dry-run           ローカルディスクへ JSON ファイルを出力
  --limit <number>    処理対象の件数を制限
`);
    process.exit(0);
  }

  const dataDir = values["data-dir"]!;
  const outputDir = values["output-dir"];
  const dryRun = values["dry-run"] ?? false;
  const limit = values.limit ? parseInt(values.limit, 10) : undefined;
  const targetType = values.type;

  const transformer = transformerMap[targetType as keyof typeof transformerMap];

  if (!transformer) {
    console.error(`❌ Unknown target type: "${targetType}"`);
    console.error(`Available types: ${Object.keys(transformerMap).join(", ")}`);
    process.exit(1);
  }

  console.log("==================================================");
  console.log(" 🧬 O*NET Data Processor Pipeline");
  console.log("==================================================");
  console.log(` Target     : ${transformer.name} (${targetType})`);
  console.log(` Mode       : ${dryRun ? "DRY-RUN (Local JSON)" : "PRODUCTION"}`);
  console.log(` Data Dir   : ${dataDir}`);
  console.log("--------------------------------------------------");

  try {
    await runPipeline({
      transformer,
      dataDir,
      outputDir,
      dryRun,
      limit,
    });
  } catch (error) {
    console.error("\n❌ Pipeline execution failed:");
    console.error(error);
    process.exit(1);
  }
}

main();