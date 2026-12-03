import test from "node:test";
import assert from "node:assert/strict";
import { query, db } from "../src/index.js";


test("basic select query with parameters", () => {
  const q = query("users").select("id", "name").where("active", "=", 1);
  const res = q.toSQL();
  assert.equal(res.sql, "SELECT id, name FROM users WHERE active = ?");
  assert.deepEqual(res.params, [1]);
});

test("select all default", () => {
  const q = query("posts");
  const res = q.toSQL();
  assert.equal(res.sql, "SELECT * FROM posts");
  assert.deepEqual(res.params, []);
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


test("orderBy with direction", () => {
  const q = query("users").select("id").orderBy("created_at", "DESC");
  const res = q.toSQL();
  assert.equal(res.sql, "SELECT id FROM users ORDER BY created_at DESC");
  assert.deepEqual(res.params, []);
  assert.throws(() => query("users").orderBy("id", "UP"), /Invalid ORDER BY/);
});

test("pagination limit and offset", () => {
  const q = query("items").select("id").limit(10).offset(20);
  const res = q.toSQL();
  assert.equal(res.sql, "SELECT id FROM items LIMIT ? OFFSET ?");
  assert.deepEqual(res.params, [10, 20]);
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
