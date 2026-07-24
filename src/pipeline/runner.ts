import { mkdir, writeFile } from "fs/promises";
import { dirname, join } from "path";
import type { Transformer } from "@/transformers/types";

export interface PipelineOptions<TContext, TOutput> {
  transformer: Transformer<TContext, TOutput>;
  dataDir?: string;
  outputDir?: string;
  dryRun?: boolean;
  limit?: number;
}

export async function runPipeline<TContext, TOutput>(
  options: PipelineOptions<TContext, TOutput>
): Promise<void> {
  const {
    transformer,
    dataDir = "./data/onet/30.3",
    outputDir = `./dist/onet/30.3/${transformer.name}`,
    dryRun = false,
    limit,
  } = options;

  console.log(`🚀 Starting pipeline for [${transformer.name}]...`);
  console.log(`📦 Loading context into memory...`);
  
  const startTime = Date.now();
  const context = await transformer.loadContext(dataDir);
  
  let keys = transformer.getKeys(context);
  if (limit && limit > 0) {
    keys = keys.slice(0, limit);
  }

  console.log(`⚙️ Processing ${keys.length} items...`);

  let processedCount = 0;
  let successCount = 0;
  let failedCount = 0;

  for (const key of keys) {
    processedCount++;
    const result = transformer.transform(key, context);

    if (!result) {
      failedCount++;
      continue;
    }

    if (dryRun) {
      const filePath = join(outputDir, `${key}.json`);
      await mkdir(dirname(filePath), { recursive: true });
      await writeFile(filePath, JSON.stringify(result, null, 2), "utf-8");
      successCount++;
    } else {
      // 本番アップロード処理など
      successCount++;
    }
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`🎉 [${transformer.name}] Pipeline Completed in ${duration}s! (Success: ${successCount}, Failed: ${failedCount})`);
}