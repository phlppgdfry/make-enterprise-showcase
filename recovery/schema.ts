export * from "../production/db/schema";
import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
export const receipt = sqliteTable("recovery_receipt", {
  id: integer("id").primaryKey(),
  checksum: text("checksum").notNull(),
  sourceCommit: text("source_commit").notNull(),
  backupCreatedAt: text("backup_created_at").notNull(),
  restoredAt: text("restored_at").notNull(),
});
export const importChecks = sqliteTable("recovery_import_checks", {
  id: text("id").primaryKey(),
  payload: text("payload").notNull(),
});
