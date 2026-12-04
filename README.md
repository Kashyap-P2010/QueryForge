# queryforge

Small SQL query builder for Node with zero runtime dependencies.

I wanted something clean and simple that just builds SQL strings and collects parameters without having to install a 50MB ORM or configure complex database connections.

## What it handles

- Chainable selects, joins (`INNER`, `LEFT`, `RIGHT`), `groupBy` / `having`, and nested subqueries
- Parameterized bindings across SQLite (`?`), Postgres (`$1`), and MySQL backticks
- Pattern & range filters (`whereIn`, `whereNull`, `whereBetween`, `whereLike` / `whereILike`, `whereRaw`)
- Inserts, batch `insertMany`, `ON CONFLICT ... DO UPDATE`, updates, deletes, and `seek()` cursor pagination
- Lightweight `schema.table()` descriptors, multi-statement `db.transaction()`, and `.d.ts` types

## Quick Start

```javascript
import { query } from "./src/index.js";

const { sql, params } = query("users")
  .select("id", "name")
  .where("active", "=", 1)
  .toSQL();
```
