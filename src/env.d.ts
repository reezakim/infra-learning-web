/// <reference types="astro/client" />

interface Database {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<{ meta: { changes: number } }[]>;
}
interface Statement {
  bind(...values: unknown[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number; last_row_id: number } }>;
}

declare module 'cloudflare:workers' {
  export const env: {
    DB?: Database;
    /** For example https://name.cloudflareaccess.com */
    ACCESS_TEAM?: string;
    /** Application Audience (AUD) tag of the Access application. */
    ACCESS_AUD?: string;
    ADMIN_EMAIL?: string;
  };
}

declare namespace App {
  interface Locals {
    /** Set by the middleware on /admin pages. */
    admin?: string;
  }
}
