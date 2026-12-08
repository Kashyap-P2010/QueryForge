# queryforge

Small SQL query builder for Node with zero runtime dependencies.

I wanted something clean and simple that just builds SQL strings and collects parameters without having to install a 50MB ORM or configure complex database connections.



## What it handles

- Chainable selects, joins (`INNER`, `LEFT`, `RIGHT`), `groupBy` / `having`, and nested subqueries
- Parameterized bindings across SQLite (`?`), Postgres (`$1`), and MySQL backticks
- Pattern & range filters (`whereIn`, `whereNull`, `whereBetween`, `whereLike` / `whereILike`, `whereRaw`)
- Inserts, batch `insertMany`, `ON CONFLICT ... DO UPDATE`, updates, deletes, and `seek()` cursor pagination
- Lightweight `schema.table()` descriptors, multi-statement `db.transaction()`, and `.d.ts` types

## What it solves
Instead of installing a heavy ORM(Prisma,Knex), or hand-writing brittle SQL strings that kinda risk sql injection. queryforge lets you build queries using clean, chainable JavaScript methods, and compiles them into safe parameterized outputs just for SQL, PostgreSQL or MySQL, while you can pass to whichever client you already use!

## Quick Start

```javascript
import { query } from "./src/index.js";

const { sql, params } = query("users")
  .select("id", "name")
  .where("active", "=", 1)
  .toSQL();
```
