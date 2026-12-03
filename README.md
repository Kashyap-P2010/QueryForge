# queryforge

Small SQL query builder for Node with zero runtime dependencies.

I wanted something clean and simple that just builds SQL strings and collects parameters without having to install a 50MB ORM or configure complex database connections.

## Features

- Chainable query construction with `.select()`, `.from()`, and `.where()`
- Parameterized query generation to prevent SQL injection
- Compound predicates (`.andWhere()`, `.orWhere()`, `.whereIn()`)
- Sorting & pagination (`.orderBy()`, `.limit()`, `.offset()`)
- Table joins (`.join()`, `.leftJoin()`, `.rightJoin()`)
- Data mutations (`.insert()`, `.update()`, `.delete()`)
- Multi-dialect support (SQLite `?` and MySQL backtick escaping)
- Aggregations (`.groupBy()`, `.having()`)
- Nested subqueries resolution
- Schema descriptors (`schema.table()`)
- Upsert ON CONFLICT handling (Postgres & SQLite)

## Quick Start

```javascript
import { query } from "./src/index.js";

const { sql, params } = query("users")
  .select("id", "name")
  .where("active", "=", 1)
  .toSQL();
```
