import test from "node:test";
import assert from "node:assert/strict";
import { query, db, QueryBuilder } from "../src/index.js";
import { schema } from "../src/schema.js";
import { Dialect } from "../src/dialects.js";


test("basic select query and operator validation", () => {
  const { sql, params } = query("users").select("id", "name").where("active", "=", 1).toSQL();
  assert.equal(sql, "SELECT id, name FROM users WHERE active = ?");
  assert.deepEqual(params, [1]);
  assert.equal(query("posts").toSQL().sql, "SELECT * FROM posts");
  assert.throws(() => query("users").where("id", "INVALID_OP", 1), /Unsupported operator/);
});


test("compound where with andWhere and orWhere", () => {
  const q = db.select("id", "title")
    .from("posts")
    .where("published", "=", 1)
    .orWhere("author_id", "=", 42);

  const res = q.toSQL();
  assert.equal(res.sql, "SELECT id, title FROM posts WHERE published = ? OR author_id = ?");
  assert.deepEqual(res.params, [1, 42]);
  assert.ok(res.sql.includes(" OR "));
});

test("whereIn array bindings", () => {
  const q = db.select("name")
    .from("products")
    .whereIn("category_id", [10, 20, 30]);

  const res = q.toSQL();
  assert.equal(res.sql, "SELECT name FROM products WHERE category_id IN (?, ?, ?)");
  assert.deepEqual(res.params, [10, 20, 30]);
});


test("orderBy direction validation and pagination", () => {
  const ordered = query("users").select("id").orderBy("created_at", "DESC").toSQL();
  assert.equal(ordered.sql, "SELECT id FROM users ORDER BY created_at DESC");
  assert.throws(() => query("users").orderBy("id", "SIDEWAYS"), /Invalid ORDER BY direction/);

  const paged = query("items").select("id").limit(10).offset(20).toSQL();
  assert.equal(paged.sql, "SELECT id FROM items LIMIT ? OFFSET ?");
  assert.deepEqual(paged.params, [10, 20]);
});


test("distinct select projection", () => {
  const q = query("orders").select("user_id").distinct();
  const res = q.toSQL();
  assert.equal(res.sql, "SELECT DISTINCT user_id FROM orders");
  assert.deepEqual(res.params, []);
});


test("inner join clause", () => {
  const q = query("users")
    .select("users.name", "orders.total")
    .join("orders", "users.id", "=", "orders.user_id");

  const res = q.toSQL();
  assert.equal(res.sql, "SELECT users.name, orders.total FROM users INNER JOIN orders ON users.id = orders.user_id");
  assert.deepEqual(res.params, []);
  assert.match(res.sql, /INNER JOIN orders ON/);
});


test("whereNull and whereBetween", () => {
  const q = query("users")
    .whereNull("deleted_at")
    .whereBetween("age", 18, 65);

  const res = q.toSQL();
  assert.equal(res.sql, "SELECT * FROM users WHERE deleted_at IS NULL AND age BETWEEN ? AND ?");
  assert.deepEqual(res.params, [18, 65]);
  assert.equal(query("users").whereNotNull("email").toSQL().sql, "SELECT * FROM users WHERE email IS NOT NULL");
});


test("insert statement with data object", () => {
  const q = query("users").insert({ name: "Alice", email: "alice@example.com" });
  const res = q.toSQL();
  assert.equal(res.sql, "INSERT INTO users (name, email) VALUES (?, ?)");
  assert.deepEqual(res.params, ["Alice", "alice@example.com"]);
});

test("update statement with whereIn filter", () => {
  const q = query("users").whereIn("id", [1, 2]).update({ name: "Bob" });
  const res = q.toSQL();
  assert.equal(res.sql, "UPDATE users SET name = ? WHERE id IN (?, ?)");
  assert.deepEqual(res.params, ["Bob", 1, 2]);
});

test("delete statement with whereNull filter and unconstrained guards", () => {
  const q = query("users").whereNull("deleted_at").delete();
  assert.equal(q.toSQL().sql, "DELETE FROM users WHERE deleted_at IS NULL");

  assert.throws(() => query("users").delete().toSQL(), /requires a WHERE clause/);
  assert.throws(() => query("users").update({ active: 0 }).toSQL(), /requires a WHERE clause/);

  const allDel = query("users").delete().allowAll().toSQL();
  assert.equal(allDel.sql, "DELETE FROM users");
});


test("sqlite dialect emission and wildcard", () => {
  const q = query("users").select("*").where("id", "=", 1);
  const sqRes = q.toSQL("sqlite");
  assert.equal(sqRes.sql, "SELECT * FROM users WHERE id = ?");
  assert.deepEqual(sqRes.params, [1]);
  assert.equal(query("items").select("items.*").toSQL("sqlite").sql, "SELECT items.* FROM items");
});


test("groupBy and having", () => {
  const q = query("orders")
    .select("user_id")
    .groupBy("user_id")
    .having("COUNT(id)", ">", 5);

  const res = q.toSQL();
  assert.equal(res.sql, "SELECT user_id FROM orders GROUP BY user_id HAVING COUNT(id) > ?");
  assert.deepEqual(res.params, [5]);
});


test("whereRaw expression with bindings", () => {
  const q = query("items").whereRaw("price > ? AND stock > ?", 100, 0);
  const res = q.toSQL();
  assert.equal(res.sql, "SELECT * FROM items WHERE price > ? AND stock > ?");
  assert.deepEqual(res.params, [100, 0]);
});


test("pattern matching with whereLike and whereILike", () => {
  const q = query("users").whereLike("email", "%@gmail.com");
  const res = q.toSQL();
  assert.equal(res.sql, "SELECT * FROM users WHERE email LIKE ?");
  assert.deepEqual(res.params, ["%@gmail.com"]);

  const iq = query("users").whereILike("email", "%@GMAIL.COM");
  const ires = iq.toSQL();
  assert.equal(ires.sql, "SELECT * FROM users WHERE LOWER(email) LIKE LOWER(?)");
  assert.deepEqual(ires.params, ["%@GMAIL.COM"]);
});


test("nested subquery in whereIn and mysql dialect", () => {
  const sub = query("banned_users").select("id");
  const q = query("posts").whereIn("author_id", sub);

  const res = q.toSQL();
  assert.equal(res.sql, "SELECT * FROM posts WHERE author_id IN (SELECT id FROM banned_users)");
  assert.deepEqual(res.params, []);

  const myRes = query("users").where("id", "=", 1).toSQL("mysql");
  assert.equal(myRes.sql, "SELECT * FROM `users` WHERE `id` = ?");
  assert.deepEqual(myRes.params, [1]);

  const escapedMy = query("my`table").select("col`name").toSQL("mysql");
  assert.equal(escapedMy.sql, "SELECT `col``name` FROM `my``table`");
});


test("schema table definition base descriptor", () => {
  const users = schema.table("users");
  assert.equal(users.name, "users");
  assert.ok(Array.isArray(users.columns));
});


test("query builder clone preserves filters and isolates nested clauses", () => {
  const q1 = query("users").where("active", "=", 1);
  const q2 = q1.clone().where("role", "=", "admin");
  q2._wheres[0].value = 999;

  assert.equal(q1.toSQL().sql, "SELECT * FROM users WHERE active = ?");
  assert.deepEqual(q1.toSQL().params, [1]);
  assert.equal(q2.toSQL().sql, "SELECT * FROM users WHERE active = ? AND role = ?");

  const ins = query("users").insert({ name: "Alice" });
  const insCopy = ins.clone();
  assert.deepEqual(insCopy.toSQL(), { sql: "INSERT INTO users (name) VALUES (?)", params: ["Alice"] });
});


test("upsert onConflict doUpdate throws on unsupported dialect", () => {
  const q = query("users").insert({ id: 1, name: "Alice" }).onConflict("id").doUpdate({ name: "Bob" });
  const sqRes = q.toSQL("sqlite");
  assert.equal(sqRes.sql, "INSERT INTO users (id, name) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET name = ?");
  assert.deepEqual(sqRes.params, [1, "Alice", "Bob"]);
  assert.throws(() => q.toSQL("mysql"), /ON CONFLICT DO UPDATE is not supported/);
});


test("seek keyset pagination, postgres dialect, and schema columns", () => {
  const q = query("events").seek("id", 100, 20, "ASC");
  const res = q.toSQL();
  assert.equal(res.sql, "SELECT * FROM events WHERE id > ? ORDER BY id ASC LIMIT ?");
  assert.deepEqual(res.params, [100, 20]);

  const pgRes = query("users").select("*").where("id", "=", 1).toSQL("postgres");
  assert.equal(pgRes.sql, 'SELECT * FROM "users" WHERE "id" = $1');
  assert.deepEqual(pgRes.params, [1]);

  const pgEsc = query('odd"table').select('col"name').toSQL("postgres");
  assert.equal(pgEsc.sql, 'SELECT "col""name" FROM "odd""table"');

  const starRes = query("users").select("users.*").toSQL("postgres");
  assert.equal(starRes.sql, 'SELECT "users".* FROM "users"');

  const ilikePg = query("users").whereILike("email", "%@GMAIL.COM").toSQL("postgres");
  assert.equal(ilikePg.sql, 'SELECT * FROM "users" WHERE "email" ILIKE $1');
  assert.deepEqual(ilikePg.params, ["%@GMAIL.COM"]);

  const upsertRes = query("users")
    .insert({ id: 1, name: "Alice" })
    .onConflict("id")
    .doUpdate({ name: "Alice Updated" })
    .toSQL("postgres");
  assert.equal(upsertRes.sql, 'INSERT INTO "users" ("id", "name") VALUES ($1, $2) ON CONFLICT ("id") DO UPDATE SET "name" = $3');

  const users = schema.table("users", { id: "INTEGER PRIMARY KEY" }).column("email", "TEXT");
  assert.deepEqual(users.columns, ["id", "email"]);
  assert.equal(users.definitions.email, "TEXT");
});


test("batch insertMany statement and empty input validation", () => {
  const q = query("tags").insertMany([{ name: "sql" }, { name: "db" }]);
  const res = q.toSQL();
  assert.equal(res.sql, "INSERT INTO tags (name) VALUES (?), (?)");
  assert.deepEqual(res.params, ["sql", "db"]);

  assert.throws(() => query("tags").insertMany([]).toSQL(), /requires at least one record/);
});


test("transaction context compilation and runtime validation", () => {
  const tx = db.transaction((t) => {
    t.add(query("users").insert({ name: "A" }));
    t.add(query("logs").insert({ msg: "B" }));
  });

  const res = tx.toSQL("sqlite");
  assert.equal(res.sql, "BEGIN TRANSACTION; INSERT INTO users (name) VALUES (?); INSERT INTO logs (msg) VALUES (?); COMMIT;");
  assert.deepEqual(res.params, ["A", "B"]);

  assert.throws(() => new Dialect("oracle"), /Unsupported dialect/);
  assert.throws(() => schema.table(""), /Table name must be a non-empty string/);
});


test("typescript typings existence assertion", async () => {
  const fs = await import("fs");
  const content = await fs.promises.readFile(new URL("../src/index.d.ts", import.meta.url), "utf8");
  assert.ok(content.includes("export class QueryBuilder"));
  assert.ok(content.includes("select(cols: string[]): this;"));
});


test("table alias shorthand and empty table validation", async () => {
  const q = query("users AS u").select("u.id").where("u.active", "=", 1);
  const res = q.toSQL("sqlite");
  assert.equal(res.sql, "SELECT u.id FROM users AS u WHERE u.active = ?");
  assert.deepEqual(res.params, [1]);

  const idx = await import("../src/index.js");
  assert.equal(idx.VERSION, "0.5.0");

  assert.throws(() => new QueryBuilder().toSQL(), /Query target table must be specified before compilation/);
});
