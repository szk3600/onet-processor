import { describe, test, expect, mock } from "bun:test";
import { uploadGzippedJson } from "../../src/storage/uploader";

describe("Storage Uploader Module - uploadGzippedJson", () => {
  test("TS-UP-001: データをGzip圧縮し適切なメタデータで保存する", async () => {
    let savedBuffer: Buffer | null = null;
    let savedOptions: any = null;

    const mockFile = {
      save: mock(async (buf: Buffer, options: any) => {
        savedBuffer = buf;
        savedOptions = options;
      }),
    };

    const mockBucket = {
      file: mock(() => mockFile),
    };

    const testData = { onetsoc_code: "11-1011.00", title: "Chief Executives" };

    await uploadGzippedJson("onet/30.3/occupations/11-1011.00.json", testData, {
      bucketOverride: mockBucket as any,
    });

    expect(mockFile.save).toHaveBeenCalledTimes(1);

    // Gzip解凍検証 (Uint8Array から Buffer 経由で UTF-8 文字列に変換)
    const decompressed = Bun.gunzipSync(savedBuffer!);
    const uncompressedString = Buffer.from(decompressed).toString("utf-8");
    expect(JSON.parse(uncompressedString)).toEqual(testData);

    // メタデータ検証
    expect(savedOptions.metadata.contentType).toBe("application/json; charset=utf-8");
    expect(savedOptions.metadata.contentEncoding).toBe("gzip");
    expect(savedOptions.metadata.cacheControl).toBe("public, max-age=31536000, immutable");
  });

  test("TS-UP-002: エラーが発生した場合にJitter付き指数バックオフでリトライ復旧する", async () => {
    let attempts = 0;
    const mockFile = {
      save: mock(async () => {
        attempts++;
        if (attempts < 3) {
          throw new Error("GCS 503 Service Unavailable");
        }
      }),
    };

    const mockBucket = {
      file: mock(() => mockFile),
    };

    const sleepFn = mock(async (_ms: number) => {});
    const randomFn = mock(() => 0.5); // Jitter = 100ms 固定

    await uploadGzippedJson("test/path.json", { test: true }, {
      maxRetries: 3,
      sleepFn,
      randomFn,
      bucketOverride: mockBucket as any,
    });

    expect(mockFile.save).toHaveBeenCalledTimes(3);
    expect(sleepFn).toHaveBeenCalledTimes(2);

    // 1回目のリトライ遅延: 1000 + 100 = 1100ms
    expect(sleepFn.mock.calls[0][0]).toBe(1100);
    // 2回目のリトライ遅延: 2000 + 100 = 2100ms
    expect(sleepFn.mock.calls[1][0]).toBe(2100);
  });
});