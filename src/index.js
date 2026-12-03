import { QueryBuilder } from "./builder.js";
export { Dialect, dialects } from "./dialects.js";
export { QueryBuilder };


export function query(table) {
  return new QueryBuilder(table);
}

// todo add transaction manager support


export const db = {
  select: (...cols) => new QueryBuilder().select(...cols),
  from: (table, alias = null) => new QueryBuilder(table, alias),
};
