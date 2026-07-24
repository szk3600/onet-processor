import { readdir, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { parseCsvStream } from "../parser/csvStream";

interface ColumnAnomaly {
  naCount: number;
  emptyCount: number;
  nanCount: number;
  specialCharCount: number;
  minNumeric?: number;
  maxNumeric?: number;
}

interface FileReport {
  fileName: string;
  rowCount: number;
  headers: string[];
  columnAnomalies: Record<string, ColumnAnomaly>;
  orphanedRowsCount: number;
  unknownScales?: string[];
}

interface HealthReport {
  timestamp: string;
  totalFilesProcessed: number;
  totalOccupationsFound: number;
  totalTasksFound: number;
  files: Record<string, FileReport>;
  foreignKeyErrors: {
    orphanedOccupations: Record<string, number>;
    orphanedTasks: Record<string, number>;
  };
  summary: {
    status: "HEALTHY" | "NEEDS_ATTENTION";
    message: string;
  };
}

const RAW_DIR = "./data/raw_csv";
const REPORT_DIR = "./reports";
const FIXTURE_DIR = "./tests/fixtures";
const SAMPLE_ONETSOC_CODE = "11-1011.00"; // CEO をサンプルフィクスチャとして抽出

const KNOWN_SCALES = new Set(["IM", "FT", "LV"]);

async function runVerification() {
  console.log("🔍 [Phase 1] Starting CSV data health scanning and profiling...\n");

  const files = (await readdir(RAW_DIR)).filter((f) => f.endsWith(".csv"));
  if (files.length === 0) {
    console.error(`❌ No CSV files found in ${RAW_DIR}`);
    process.exit(1);
  }

  console.log(`📁 Found ${files.length} CSV files in ${RAW_DIR}`);

  // Step 1: 親データマスタ（onetsoc_code, task_id）の事前収集
  const validOccupationCodes = new Set<string>();
  const validTaskIds = new Set<string>();

  const occFile = findFile(files, "occupation_data.csv");
  if (occFile) {
    const occPath = join(RAW_DIR, occFile);
    const fileObj = Bun.file(occPath);
    const fileSize = fileObj.size;
    console.log(`\n🔍 --- DIAGNOSTIC LOGS: ${occFile} ---`);
    console.log(`- File path: ${occPath}`);
    console.log(`- File size: ${fileSize} bytes`);

    if (fileSize > 0) {
      const rawHead = (await fileObj.text()).slice(0, 300);
      console.log(`- Raw First 300 chars: ${JSON.stringify(rawHead)}`);
    }

    let count = 0;
    for await (const row of parseCsvStream<Record<string, string>>(occPath)) {
      count++;
      if (count === 1) {
        console.log(`- First Parsed Row Object:`, row);
        const resolvedCode = getFlexibleKey(row, [
          "onetsoc_code",
          "onetsoccode",
          "o*net-soc code",
          "code",
        ]);
        console.log(`- Resolved Key 'onetsoc_code' -> value: "${resolvedCode}"`);
      }
      const code = getFlexibleKey(row, [
        "onetsoc_code",
        "onetsoccode",
        "o*net-soc code",
        "code",
      ]);
      if (code) {
        validOccupationCodes.add(code);
      }
    }
    console.log(`- Total rows processed in ${occFile}: ${count}`);
    console.log(`-------------------------------------------\n`);
  } else {
    console.warn("⚠️ occupation_data.csv was not found for parent code validation.");
  }

  // Task Master 収集
  const taskFile = findFile(files, "task_statements.csv");
  if (taskFile) {
    const taskPath = join(RAW_DIR, taskFile);
    let count = 0;
    for await (const row of parseCsvStream<Record<string, string>>(taskPath)) {
      count++;
      const tid = getFlexibleKey(row, ["task_id", "taskid", "task id"]);
      if (tid) {
        validTaskIds.add(tid);
      }
    }
    console.log(`✅ Loaded ${validTaskIds.size} valid task IDs from ${taskFile} (${count} rows)`);
  } else {
    console.warn("⚠️ task_statements.csv was not found for parent task_id validation.");
  }

  console.log(`✅ FK Base Master Status: ${validOccupationCodes.size} occupations, ${validTaskIds.size} tasks\n`);

  const report: HealthReport = {
    timestamp: new Date().toISOString(),
    totalFilesProcessed: files.length,
    totalOccupationsFound: validOccupationCodes.size,
    totalTasksFound: validTaskIds.size,
    files: {},
    foreignKeyErrors: {
      orphanedOccupations: {},
      orphanedTasks: {},
    },
    summary: {
      status: "HEALTHY",
      message: "All files scanned successfully.",
    },
  };

  const sampleFixtures: Record<string, any[]> = {};

  // Step 2: 各 CSV の完全走査 & 分析
  for (const file of files) {
    const filePath = join(RAW_DIR, file);
    let rowCount = 0;
    let headers: string[] = [];
    const columnAnomalies: Record<string, ColumnAnomaly> = {};
    const unknownScales = new Set<string>();
    let orphanedCount = 0;

    const fixtureRows: any[] = [];

    for await (const row of parseCsvStream<Record<string, string>>(filePath)) {
      rowCount++;
      if (headers.length === 0) {
        headers = Object.keys(row);
        headers.forEach((h) => {
          columnAnomalies[h] = {
            naCount: 0,
            emptyCount: 0,
            nanCount: 0,
            specialCharCount: 0,
          };
        });
      }

      const occCode = getFlexibleKey(row, ["onetsoc_code", "onetsoccode", "o*net-soc code", "code"]);
      const taskId = getFlexibleKey(row, ["task_id", "taskid", "task id"]);

      // 代表サンプルのフィクスチャ抽出 (CEO)
      if (occCode === SAMPLE_ONETSOC_CODE) {
        fixtureRows.push(row);
      }

      // 外部キー検証 (onetsoc_code)
      if (occCode && validOccupationCodes.size > 0 && file !== occFile) {
        if (!validOccupationCodes.has(occCode)) {
          orphanedCount++;
          report.foreignKeyErrors.orphanedOccupations[file] =
            (report.foreignKeyErrors.orphanedOccupations[file] || 0) + 1;
        }
      }

      // 外部キー検証 (task_id)
      if (taskId && validTaskIds.size > 0 && file !== taskFile) {
        if (!validTaskIds.has(taskId)) {
          report.foreignKeyErrors.orphanedTasks[file] =
            (report.foreignKeyErrors.orphanedTasks[file] || 0) + 1;
        }
      }

      // スケール ID 検証
      const scaleId = getFlexibleKey(row, ["scale_id", "scaleid"]);
      if (scaleId) {
        const scale = scaleId.toUpperCase();
        if (scale && !KNOWN_SCALES.has(scale)) {
          unknownScales.add(scale);
        }
      }

      // カラムデータ品質検証
      for (const [col, val] of Object.entries(row)) {
        const stats = columnAnomalies[col] || {
          naCount: 0,
          emptyCount: 0,
          nanCount: 0,
          specialCharCount: 0,
        };

        const trimmed = (val || "").trim();

        if (trimmed === "") {
          stats.emptyCount++;
        } else if (trimmed === "N/A") {
          stats.naCount++;
        } else if (col.includes("value") || col.includes("percent") || col.includes("score")) {
          const num = Number(trimmed);
          if (isNaN(num)) {
            stats.nanCount++;
          } else {
            stats.minNumeric = stats.minNumeric !== undefined ? Math.min(stats.minNumeric, num) : num;
            stats.maxNumeric = stats.maxNumeric !== undefined ? Math.max(stats.maxNumeric, num) : num;
          }
        }

        if (/[\r\n\t]/.test(val || "")) {
          stats.specialCharCount++;
        }

        columnAnomalies[col] = stats;
      }
    }

    if (fixtureRows.length > 0) {
      sampleFixtures[file] = fixtureRows;
    }

    report.files[file] = {
      fileName: file,
      rowCount,
      headers,
      columnAnomalies,
      orphanedRowsCount: orphanedCount,
      unknownScales: Array.from(unknownScales),
    };
  }

  // ステータス判定
  const hasOrphans =
    Object.keys(report.foreignKeyErrors.orphanedOccupations).length > 0 ||
    Object.keys(report.foreignKeyErrors.orphanedTasks).length > 0;

  if (hasOrphans) {
    report.summary.status = "NEEDS_ATTENTION";
    report.summary.message = "Orphaned rows or foreign key mismatches detected. Human review required.";
  }

  // レポートおよびフィクスチャの保存
  await mkdir(REPORT_DIR, { recursive: true });
  await mkdir(FIXTURE_DIR, { recursive: true });

  await Bun.write(join(REPORT_DIR, "data_health_report.json"), JSON.stringify(report, null, 2));
  await Bun.write(
    join(FIXTURE_DIR, "sample_ceo_11-1011.00.json"),
    JSON.stringify(sampleFixtures, null, 2)
  );

  console.log("📊 --- Scan Summary ---");
  console.log(`Total Files Scanned: ${files.length}`);
  console.log(`Occupations Found: ${validOccupationCodes.size}`);
  console.log(`Tasks Found: ${validTaskIds.size}`);
  console.log(`Status: ${report.summary.status}`);
  console.log(`Report Output: ${REPORT_DIR}/data_health_report.json`);
  console.log(`Fixture Output: ${FIXTURE_DIR}/sample_ceo_11-1011.00.json`);

  if (hasOrphans) {
    console.warn("\n⚠️ Foreign Key Mismatches Detected:");
    console.warn("Orphaned Occupations:", report.foreignKeyErrors.orphanedOccupations);
    console.warn("Orphaned Tasks:", report.foreignKeyErrors.orphanedTasks);
  } else {
    console.log("\n🎉 No foreign key mismatches found!");
  }
}

function findFile(files: string[], targetName: string): string | undefined {
  const normTarget = targetName.toLowerCase().replace(/[^a-z0-9]/g, "");
  return files.find((f) => f.toLowerCase().replace(/[^a-z0-9]/g, "") === normTarget);
}

function getFlexibleKey(row: Record<string, string>, possibleKeys: string[]): string | undefined {
  const normalizedMap = new Map<string, string>();
  for (const [k, v] of Object.entries(row)) {
    normalizedMap.set(k.toLowerCase().replace(/[^a-z0-9]/g, ""), v);
  }

  for (const pk of possibleKeys) {
    const normKey = pk.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (normalizedMap.has(normKey)) {
      return normalizedMap.get(normKey);
    }
  }
  return undefined;
}

runVerification().catch(console.error);