export class TableDefinition {
  constructor(name) {
    this.name = name;
    this.columns = [];
  }
}

// todo add column definitions and validation


export const schema = {
  table(name) {
    return new TableDefinition(name);
  }
};
