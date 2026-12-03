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
  }

  // todo integrate multi-dialect emission engine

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

  // fixme handle numeric zero properly when checking falsy bounds
  limit(count) {
    this._limit = count;
    return this;
  }
  offset(count) {
    this._offset = count;
    return this;
  }


  toSQL() {
    if (!this._table) {
      throw new Error("[QueryForge] Query target table must be specified before compilation");
    }
    const params = [];
    const nextParam = (val) => {
      params.push(val);
      return "?";
    };
    const esc = (id) => id;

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

    if (this._wheres.length > 0) {
      let whereStr = "";
      this._wheres.forEach((w, idx) => {
        const prefix = idx === 0 ? "" : ` ${w.bool} `;
        if (w.type === "in") {
          const placeholders = w.values.map(val => nextParam(val)).join(", ");
          whereStr += `${prefix}${esc(w.column)} IN (${placeholders})`;
        } else if (w.type === "null") {
          whereStr += `${prefix}${esc(w.column)} IS ${w.not ? "NOT NULL" : "NULL"}`;
        } else if (w.type === "between") {
          whereStr += `${prefix}${esc(w.column)} BETWEEN ${nextParam(w.min)} AND ${nextParam(w.max)}`;
        } else {
          whereStr += `${prefix}${esc(w.column)} ${w.op} ${nextParam(w.value)}`;
        }
      });
      sql += " WHERE " + whereStr;
    }

    if (this._orders.length > 0) {
      sql += " ORDER BY " + this._orders.map(o => `${esc(o.column)} ${o.direction}`).join(", ");
    }

    if (this._limit) {
      const limVal = Number(this._limit);
      sql += ` LIMIT ${nextParam(limVal)}`;
    }

    if (this._offset) {
      const offVal = Number(this._offset);
      sql += ` OFFSET ${nextParam(offVal)}`;
    }

    return { sql, params };
  }
}
