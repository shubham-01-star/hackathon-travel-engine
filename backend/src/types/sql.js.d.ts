declare module 'sql.js' {
  export type SqlValue = string | number | Uint8Array | null;

  /** Bind-compatible parameter — broader than SqlValue to accept Express params etc. */
  export type BindParams = (SqlValue | string[] | boolean)[] | Record<string, SqlValue>;

  export interface QueryExecResult {
    columns: string[];
    values: SqlValue[][];
  }

  export interface Database {
    run(sql: string, params?: BindParams): Database;
    exec(sql: string, params?: BindParams): QueryExecResult[];
    export(): Uint8Array;
    close(): void;
  }

  export interface SqlJsStatic {
    Database: new (data?: ArrayLike<number> | Buffer | null) => Database;
  }

  export default function initSqlJs(config?: Record<string, unknown>): Promise<SqlJsStatic>;

  export { Database as Database };
}
