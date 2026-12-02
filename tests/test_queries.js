import test from "node:test";
import assert from "node:assert/strict";
import { query } from "../src/index.js";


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
