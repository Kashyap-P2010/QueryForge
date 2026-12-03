export class Dialect {
  constructor(name) {
    this.name = name;
  }


  escapeIdentifier(id) {
    if (id === "*") return "*";
    if (id.includes(".")) {
      return id.split(".").map(part => this.escapeIdentifier(part)).join(".");
    }

    if (this.name === "mysql") return `\`${id.replace(/`/g, "``")}\``;
    return id;
  }

  formatPlaceholder(index) {
    return "?";
  }
}

// todo add postgres $1 placeholder and double quote escaping


export const dialects = {
  sqlite: new Dialect("sqlite"),
  mysql: new Dialect("mysql")
};
