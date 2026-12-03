export class Dialect {
  constructor(name = "sqlite") {
    this.name = name;
  }


  escapeIdentifier(id) {
    if (id === "*") return "*";
    if (id.includes(".")) {
      return id.split(".").map(part => this.escapeIdentifier(part)).join(".");
    }

    return id;
  }

  formatPlaceholder(index) {
    return "?";
  }
}

// todo add mysql backtick and postgres $1 placeholder support


export const dialects = {
  sqlite: new Dialect("sqlite")
};
