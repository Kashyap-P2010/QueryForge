import { query } from "./src/index.js";


// todo add multi-dialect SQL examples
const { sql, params } = query("users")
  .select("id", "username", "email")
  .where("status", "=", "active")
  .orderBy("created_at", "DESC")
  .limit(10)
  .toSQL();

console.log("SQL:", sql);
console.log("Params:", params);
