import { query } from "./src/index.js";


// todo add mysql and postgres examples once dialects are implemented
const { sql, params } = query("users")
  .select("id", "username", "email")
  .where("status", "=", "active")
  .orderBy("created_at", "DESC")
  .limit(10)
  .toSQL("sqlite");

console.log("SQL (SQLite):", sql);
console.log("Params:", params);
