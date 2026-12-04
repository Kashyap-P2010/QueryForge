import { QueryBuilder } from "./builder.js";
export { Dialect, dialects } from "./dialects.js";
export { TableDefinition, schema } from "./schema.js";
export { QueryBuilder };


export function query(table) {
  return new QueryBuilder(table);
}

export class TransactionContext {
  constructor() {
    this._queries = [];
  }

  add(query) {
    this._queries.push(query);
  }

  toSQL(dialect = "sqlite") {
    const start = dialect === "postgres" ? "BEGIN;" : "BEGIN TRANSACTION;";
    const end = "COMMIT;";
    const parts = [start];
    const params = [];
    this._queries.forEach(q => {
      const res = q.toSQL(dialect);
      parts.push(res.sql + ";");
      params.push(...res.params);
    });
    parts.push(end);
    return { sql: parts.join(" "), params };
  }
}


export const db = {
  select: (...cols) => new QueryBuilder().select(...cols),
  from: (table, alias = null) => new QueryBuilder(table, alias),
  transaction: (fn) => {
    const tx = new TransactionContext();
    fn(tx);
    return tx;
  }
};

// intentionally pure SQL compiler (bring your own sqlite/pg pool driver)
export const VERSION = "0.5.0";

