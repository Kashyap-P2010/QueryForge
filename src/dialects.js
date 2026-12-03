export class Dialect {
  constructor(name) {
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


export const dialects = {
  sqlite: new Dialect("sqlite"),
  mysql: new Dialect("mysql"),
  postgres: new Dialect("postgres")
};
