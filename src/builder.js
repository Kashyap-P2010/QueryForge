import { dialects } from "./dialects.js";


const VALID_OPS = new Set(["=", "!=", "<>", "<", "<=", ">", ">=", "LIKE", "ILIKE", "IS", "IS NOT"]);

function validateOp(op) {
  const norm = String(op).trim().toUpperCase();
  if (!VALID_OPS.has(norm)) {
    throw new Error(`[QueryForge] Unsupported operator: '${op}'`);
  }
  return norm;
}


export class QueryBuilder {
  constructor(table = "", alias = null) {
    this._table = table;
    this._alias = alias;
    this._fields = [];
    this._wheres = [];
    this._orders = [];
    this._limit = null;
    this._offset = null;
    this._distinct = false;
    this._joins = [];
    this._type = "SELECT";
    this._insertData = null;
    this._updateData = null;
    this._allowUnconstrained = false;
    this._groups = [];
    this._havings = [];
    this._conflictTarget = null;
    this._conflictUpdate = null;
    this._insertManyData = null;
  }

  // todo add transaction support wrapper in main entrypoint

  select(...cols) {
    if (cols.length === 1 && Array.isArray(cols[0])) {
      cols = cols[0];
    }
    this._fields.push(...cols);
    return this;
  }

  distinct() {
    this._distinct = true;
    return this;
  }

  // handle 'table as alias' shorthand cleanly when passed to from()
  from(table, alias = null) {
    if (table.toLowerCase().includes(" as ")) {
      const parts = table.split(/\s+as\s+/i);
      this._table = parts[0].trim();
      this._alias = parts[1].trim();
    } else {
      this._table = table;
      this._alias = alias;
    }
    return this;
  }


  where(column, op, value) {
    return this.andWhere(column, op, value);
  }
  andWhere(column, op, value) {
    if (value === undefined) {
      value = op;
      op = "=";
    }
    const normOp = validateOp(op);
    this._wheres.push({ type: "basic", column, op: normOp, value, bool: "AND" });
    return this;
  }

  orWhere(column, op, value) {
    if (value === undefined) {
      value = op;
      op = "=";
    }
    const normOp = validateOp(op);
    this._wheres.push({ type: "basic", column, op: normOp, value, bool: "OR" });
    return this;
  }

  whereIn(column, values) {
    this._wheres.push({ type: "in", column, values, bool: "AND" });
    return this;
  }

  whereNull(column) {
    this._wheres.push({ type: "null", column, bool: "AND", not: false });
    return this;
  }
  whereNotNull(column) {
    this._wheres.push({ type: "null", column, bool: "AND", not: true });
    return this;
  }

  whereBetween(column, min, max) {
    this._wheres.push({ type: "between", column, min, max, bool: "AND" });
    return this;
  }

  whereRaw(sql, ...params) {
    this._wheres.push({ type: "raw", sql, params, bool: "AND" });
    return this;
  }

  whereLike(column, pattern) {
    this._wheres.push({ type: "like", column, pattern, bool: "AND", iLike: false });
    return this;
  }
  whereILike(column, pattern) {
    this._wheres.push({ type: "like", column, pattern, bool: "AND", iLike: true });
    return this;
  }


  join(table, first, op, second) {
    return this.innerJoin(table, first, op, second);
  }
  innerJoin(table, first, op, second) {
    const normOp = validateOp(op);
    this._joins.push({ type: "INNER JOIN", table, first, op: normOp, second });
    return this;
  }

  leftJoin(table, first, op, second) {
    const normOp = validateOp(op);
    this._joins.push({ type: "LEFT JOIN", table, first, op: normOp, second });
    return this;
  }

  rightJoin(table, first, op, second) {
    const normOp = validateOp(op);
    this._joins.push({ type: "RIGHT JOIN", table, first, op: normOp, second });
    return this;
  }


  orderBy(column, direction = "ASC") {
    const dir = String(direction).toUpperCase();
    if (!["ASC", "DESC"].includes(dir)) {
      throw new Error(`[QueryForge] Invalid ORDER BY direction: '${direction}'`);
    }
    this._orders.push({ column, direction: dir });
    return this;
  }

  groupBy(...columns) {
    this._groups.push(...columns);
    return this;
  }

  having(column, op, value) {
    const normOp = validateOp(op);
    this._havings.push({ column, op: normOp, value });
    return this;
  }

  limit(count) {
    this._limit = count;
    return this;
  }
  offset(count) {
    this._offset = count;
    return this;
  }

  // todo benchmark seek cursor vs offset on large tables
  seek(column, afterValue, limit, direction = "ASC") {
    const dir = String(direction).toUpperCase();
    if (!["ASC", "DESC"].includes(dir)) {
      throw new Error(`[QueryForge] Invalid ORDER BY direction: '${direction}'`);
    }
    const op = dir === "DESC" ? "<" : ">";
    this.where(column, op, afterValue);
    this.orderBy(column, dir);
    this.limit(limit);
    return this;
  }


  insert(data) {
    this._type = "INSERT";
    this._insertData = data;
    return this;
  }

  insertMany(records) {
    this._type = "INSERT_MANY";
    this._insertManyData = records;
    return this;
  }

  update(data) {
    this._type = "UPDATE";
    this._updateData = data;
    return this;
  }

  delete() {
    this._type = "DELETE";
    return this;
  }

  allowAll() {
    this._allowUnconstrained = true;
    return this;
  }

  onConflict(target) {
    this._conflictTarget = target;
    return this;
  }
  doUpdate(data) {
    this._conflictUpdate = data;
    return this;
  }


  clone() {
    const copy = new QueryBuilder(this._table, this._alias);
    copy._fields = [...this._fields];
    copy._wheres = this._wheres.map(w => ({ ...w }));
    copy._joins = this._joins.map(j => ({ ...j }));
    copy._orders = this._orders.map(o => ({ ...o }));
    copy._groups = [...this._groups];
    copy._havings = this._havings.map(h => ({ ...h }));
    copy._limit = this._limit;
    copy._offset = this._offset;
    copy._distinct = this._distinct;
    copy._type = this._type;
    copy._insertData = this._insertData ? { ...this._insertData } : null;
    copy._updateData = this._updateData ? { ...this._updateData } : null;
    copy._allowUnconstrained = this._allowUnconstrained;
    copy._conflictTarget = this._conflictTarget;
    copy._conflictUpdate = this._conflictUpdate ? { ...this._conflictUpdate } : null;
    copy._insertManyData = this._insertManyData ? this._insertManyData.map(r => ({ ...r })) : null;
    return copy;
  }


  _compileWhere(esc, nextParam, params, dialectName = "sqlite") {
    if (this._wheres.length === 0) return "";
    let whereStr = "";
    this._wheres.forEach((w, idx) => {
      const prefix = idx === 0 ? "" : ` ${w.bool} `;
      if (w.type === "in") {
        if (w.values && typeof w.values.toSQL === "function") {
          const subRes = w.values.toSQL(dialectName);
          params.push(...subRes.params);
          whereStr += `${prefix}${esc(w.column)} IN (${subRes.sql})`;
        } else {
          const placeholders = w.values.map(val => nextParam(val)).join(", ");
          whereStr += `${prefix}${esc(w.column)} IN (${placeholders})`;
        }
      } else if (w.type === "null") {
        whereStr += `${prefix}${esc(w.column)} IS ${w.not ? "NOT NULL" : "NULL"}`;
      } else if (w.type === "between") {
        whereStr += `${prefix}${esc(w.column)} BETWEEN ${nextParam(w.min)} AND ${nextParam(w.max)}`;
      } else if (w.type === "like") {
        if (w.iLike) {
          if (dialectName.toLowerCase() === "sqlite") {
            whereStr += `${prefix}LOWER(${esc(w.column)}) LIKE LOWER(${nextParam(w.pattern)})`;
          } else {
            whereStr += `${prefix}${esc(w.column)} ILIKE ${nextParam(w.pattern)}`;
          }
        } else {
          whereStr += `${prefix}${esc(w.column)} LIKE ${nextParam(w.pattern)}`;
        }
      } else if (w.type === "raw") {
        whereStr += `${prefix}${w.sql}`;
        if (w.params) params.push(...w.params);
      } else {
        whereStr += `${prefix}${esc(w.column)} ${w.op} ${nextParam(w.value)}`;
      }
    });
    return " WHERE " + whereStr;
  }


  // keep parameter bindings ordered left-to-right per dialect placeholder
  toSQL(dialectName = "sqlite") {
    if (!this._table) {
      throw new Error("[QueryForge] Query target table must be specified before compilation");
    }
    const d = (typeof dialects !== "undefined" && dialects[dialectName.toLowerCase()]) 
      ? dialects[dialectName.toLowerCase()] 
      : { escapeIdentifier: (s) => s, formatPlaceholder: () => "?" };

    const params = [];
    let paramIndex = 1;

    const nextParam = (val) => {
      params.push(val);
      if (typeof d.formatPlaceholder === "function") {
        return d.formatPlaceholder(paramIndex++);
      }
      return "?";
    };

    const esc = (id) => d.escapeIdentifier(id);

    if (this._type === "INSERT" && this._insertData) {
      const keys = Object.keys(this._insertData);
      const cols = keys.map(k => esc(k)).join(", ");
      const placeholders = keys.map(k => nextParam(this._insertData[k])).join(", ");
      let sql = `INSERT INTO ${esc(this._table)} (${cols}) VALUES (${placeholders})`;

      if (this._conflictTarget && this._conflictUpdate) {
        const dName = dialectName.toLowerCase();
        if (dName === "postgres" || dName === "sqlite") {
          const upKeys = Object.keys(this._conflictUpdate);
          const upClauses = upKeys.map(k => `${esc(k)} = ${nextParam(this._conflictUpdate[k])}`).join(", ");
          sql += ` ON CONFLICT (${esc(this._conflictTarget)}) DO UPDATE SET ${upClauses}`;
        } else {
          throw new Error(`[QueryForge] ON CONFLICT DO UPDATE is not supported for dialect: ${dialectName}`);
        }
      }
      return { sql, params };
    }

    if (this._type === "INSERT_MANY") {
      if (!Array.isArray(this._insertManyData) || this._insertManyData.length === 0) {
        throw new Error("[QueryForge] insertMany() requires at least one record");
      }
      const keys = Object.keys(this._insertManyData[0]);
      const cols = keys.map(k => esc(k)).join(", ");
      const rowStrings = [];
      for (const row of this._insertManyData) {
        const vals = [];
        for (const k of keys) {
          vals.push(nextParam(row[k]));
        }
        rowStrings.push(`(${vals.join(", ")})`);
      }
      const sql = `INSERT INTO ${esc(this._table)} (${cols}) VALUES ${rowStrings.join(", ")}`;
      return { sql, params };
    }

    if (this._type === "UPDATE" && this._updateData) {
      if (this._wheres.length === 0 && !this._allowUnconstrained) {
        throw new Error("[QueryForge] UPDATE/DELETE requires a WHERE clause unless .allowAll() is explicitly called");
      }
      const keys = Object.keys(this._updateData);
      const setClauses = keys.map(k => `${esc(k)} = ${nextParam(this._updateData[k])}`).join(", ");
      let sql = `UPDATE ${esc(this._table)} SET ${setClauses}`;
      sql += this._compileWhere(esc, nextParam, params, dialectName);
      return { sql, params };
    }

    if (this._type === "DELETE") {
      if (this._wheres.length === 0 && !this._allowUnconstrained) {
        throw new Error("[QueryForge] UPDATE/DELETE requires a WHERE clause unless .allowAll() is explicitly called");
      }
      let sql = `DELETE FROM ${esc(this._table)}`;
      sql += this._compileWhere(esc, nextParam, params, dialectName);
      return { sql, params };
    }

    const cols = this._fields.length > 0 ? this._fields.map(f => esc(f)).join(", ") : "*";
    let tblStr = esc(this._table);
    if (this._alias) {
      tblStr += ` AS ${esc(this._alias)}`;
    }
    let sql = `SELECT ${this._distinct ? "DISTINCT " : ""}${cols} FROM ${tblStr}`;

    if (this._joins.length > 0) {
      this._joins.forEach(j => {
        let jTable = esc(j.table);
        sql += ` ${j.type} ${jTable} ON ${esc(j.first)} ${j.op} ${esc(j.second)}`;
      });
    }

    sql += this._compileWhere(esc, nextParam, params, dialectName);

    if (this._groups.length > 0) {
      sql += " GROUP BY " + this._groups.map(g => esc(g)).join(", ");
    }

    if (this._havings.length > 0) {
      const hParts = this._havings.map(h => `${esc(h.column)} ${h.op} ${nextParam(h.value)}`);
      sql += " HAVING " + hParts.join(" AND ");
    }

    if (this._orders.length > 0) {
      sql += " ORDER BY " + this._orders.map(o => `${esc(o.column)} ${o.direction}`).join(", ");
    }

    if (this._limit !== null) {
      sql += ` LIMIT ${nextParam(this._limit)}`;
    }

    if (this._offset !== null) {
      sql += ` OFFSET ${nextParam(this._offset)}`;
    }

    return { sql, params };
  }
}
