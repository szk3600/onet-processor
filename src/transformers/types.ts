/**
 * 汎用 Transformer インターフェース
 */
export interface Transformer<TContext, TOutput> {
  name: string;
  loadContext: (dataDir: string) => Promise<TContext>;
  getKeys: (context: TContext) => string[];
  transform: (key: string, context: TContext) => TOutput | null;
}