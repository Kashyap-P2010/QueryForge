export class QueryBuilder {
  constructor(table?: string, alias?: string | null);
  select(cols: string[]): this;
  select(...cols: string[]): this;
  distinct(): this;
  from(table: string, alias?: string | null): this;
  where(column: string, op: string, value?: any): this;
  andWhere(column: string, op: string, value?: any): this;
  orWhere(column: string, op: string, value?: any): this;
  whereIn(column: string, values: any[] | QueryBuilder): this;
  whereNull(column: string): this;
  whereNotNull(column: string): this;
  whereBetween(column: string, min: any, max: any): this;
  whereRaw(sql: string, ...params: any[]): this;
  whereLike(column: string, pattern: string): this;
  whereILike(column: string, pattern: string): this;
  join(table: string, first: string, op: string, second: string): this;
  innerJoin(table: string, first: string, op: string, second: string): this;
  leftJoin(table: string, first: string, op: string, second: string): this;
  rightJoin(table: string, first: string, op: string, second: string): this;
  orderBy(column: string, direction?: "ASC" | "DESC"): this;
  groupBy(...columns: string[]): this;
  having(column: string, op: string, value: any): this;
  limit(count: number): this;
  offset(count: number): this;
  seek(column: string, afterValue: any, limit: number, direction?: "ASC" | "DESC"): this;
  insert(data: Record<string, any>): this;
  insertMany(records: Record<string, any>[]): this;
  update(data: Record<string, any>): this;
  delete(): this;
  allowAll(): this;
  onConflict(target: string): this;
  doUpdate(data: Record<string, any>): this;
  clone(): QueryBuilder;
  toSQL(dialect?: "sqlite" | "postgres" | "mysql"): { sql: string; params: any[] };
}

export class Dialect {
  constructor(name: string);
  escapeIdentifier(id: string): string;
  formatPlaceholder(index: number): string;
}

export const dialects: Record<string, Dialect>;

export class TableDefinition {
  constructor(name: string, columnDefs?: Record<string, string>);
  name: string;
  definitions: Record<string, string>;
  columns: string[];
  column(colName: string, colType?: string): this;
}

export const schema: {
  table(name: string, columnDefs?: Record<string, string>): TableDefinition;
};

export class TransactionContext {
  add(query: QueryBuilder): void;
  toSQL(dialect?: string): { sql: string; params: any[] };
}

export function query(table?: string): QueryBuilder;
export const db: {
  select: (...cols: string[]) => QueryBuilder;
  from: (table: string, alias?: string | null) => QueryBuilder;
  transaction: (fn: (tx: TransactionContext) => void) => TransactionContext;
};
export const VERSION: string;

