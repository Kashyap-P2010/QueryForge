import { query } from "./src/index.js";


// todo add pagination and sorting once implemented
const { sql, params } = query("users")
  .select("id", "username", "email")
  .where("status", "=", "active")
  .toSQL();

console.log("SQL:", sql);
console.log("Params:", params);
