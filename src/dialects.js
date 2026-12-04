export class Dialect {
  constructor(name) {
    if (!["sqlite", "postgres", "mysql"].includes(name)) {
      throw new Error(`[QueryForge] Unsupported dialect: '${name}'`);
    }
    this.name = name;
  }


  escapeIdentifier(id) {
    if (id === "*") return "*";
    if (id.includes(".")) {
      return id.split(".").map(part => this.escapeIdentifier(part)).join(".");
    }

    if (this.name === "postgres") return `"${id.replace(/"/g, '""')}"`;
    if (this.name === "mysql") return `\`${id.replace(/`/g, "``")}\``;
    return id;
  }

  formatPlaceholder(index) {
    if (this.name === "postgres") return `$${index}`;
    return "?";
  }
}

// sqlite keeps plain table/col names unquoted unless escaped explicitly


export const dialects = {
  sqlite: new Dialect("sqlite"),
  postgres: new Dialect("postgres"),
  mysql: new Dialect("mysql")
};
