import { query } from "./src/index.js";


const { sql, params } = query("users")
  .select("id", "username", "email")
  .where("status", "=", "active")
  .orderBy("created_at", "DESC")
  .limit(10)
  .toSQL("mysql");

console.log("SQL (MySQL):", sql);
console.log("Params:", params);
