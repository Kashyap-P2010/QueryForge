export class TableDefinition {
  constructor(name, columnDefs = {}) {
    if (!name || typeof name !== "string") {
      throw new Error("[QueryForge] Table name must be a non-empty string");
    }
    this.name = name;
    this.definitions = columnDefs;
    this.columns = Object.keys(columnDefs);
  }

  column(colName, colType = "text") {
    this.definitions[colName] = colType;
    if (!this.columns.includes(colName)) this.columns.push(colName);
    return this;
  }
}

// todo FK references + index descriptors when schema builder matures


export const schema = {
  table(name, columnDefs) {
    return new TableDefinition(name, columnDefs);
  }
};
