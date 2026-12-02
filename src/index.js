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
  }

  // todo add join relations support inner left right

  select(...cols) {
    if (cols.length === 1 && Array.isArray(cols[0])) {
      cols = cols[0];
    }
    this._fields.push(...cols);
    return this;
  }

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
    let sql = `SELECT ${cols} FROM ${tblStr}`;

    if (this._wheres.length > 0) {
      const w = this._wheres[0];
      sql += ` WHERE ${esc(w.column)} ${w.op} ${nextParam(w.value)}`;
    }

    return { sql, params };
  }
}


export function query(table) {
  return new QueryBuilder(table);
}


export const db = {
  select: (...cols) => new QueryBuilder().select(...cols),
  from: (table) => new QueryBuilder(table),
};
