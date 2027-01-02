/** Read-only by default. Production writes require explicit approval and a verified backup. */
import { loadEnvConfig } from "@next/env"
import { Client } from "pg"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { LEGACY_MEDIA_ORIGIN } from "../lib/media-url"
import { migrateMedia } from "./lib/cdn-migration-transform"

loadEnvConfig(process.cwd(), true, { info() {}, error() {} })
const args = process.argv.slice(2)
const option = (name: string) => args.find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1)
const directory = resolve(".cdn-migration")
const definitions = [
  { table: "product_images", pk: "id", columns: ["objectKey"], json: [] },
  { table: "categories", pk: "id", columns: ["imageObjectKey"], json: [] },
  { table: "collections", pk: "id", columns: ["imageObjectKey", "pageContent"], json: ["pageContent"] },
  { table: "products", pk: "id", columns: ["pageContent"], json: ["pageContent"] },
  { table: "banners", pk: "id", columns: ["desktopImageKey", "mobileImageKey"], json: [] },
  { table: "site_content", pk: "key", columns: ["value"], json: ["value"] },
]
type Change = { table: string; pk: string; id: string; column: string; json: boolean; before: unknown; after: unknown }
type Journal = { version: number; database: string; backup: string; changes: Change[] }
const quote = (value: string) => `"${value.replaceAll('"', '""')}"`
const digest = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex")


async function main() {
  const apply = args.includes("--apply")
  const rollback = option("--rollback")
  const writes = apply || Boolean(rollback)
  const allowed = ["--dry-run", "--backup", "--apply", "--approved"]
  if (args.some((arg) => !allowed.includes(arg) && !arg.startsWith("--backup-file=") && !arg.startsWith("--rollback="))) throw new Error("Unknown option")
  if (writes && (!args.includes("--approved") || args.includes("--dry-run") || (apply && rollback))) {
    throw new Error("Writes require --approved after user approval; do not combine write modes or --dry-run.")
  }
  const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10_000 })
  await client.connect()
  try {
    const identity = await client.query("SELECT current_database() AS name, (SELECT system_identifier::text FROM pg_control_system()) AS cluster")
    const database = `${identity.rows[0].cluster}/${identity.rows[0].name}`
    mkdirSync(directory, { recursive: true, mode: 0o700 })
    if (args.includes("--backup")) {
      if (writes) throw new Error("Take and verify the backup in a separate read-only invocation first.")
      const filename = join(directory, `database-${new Date().toISOString().replaceAll(/[:.]/g, "-")}.dump`)
      const bin = process.env.PG_BIN || (process.platform === "win32" ? "C:/Program Files/PostgreSQL/18/bin" : "")
      const connection = new URL(process.env.DATABASE_URL!)
      const env = { ...process.env, PGHOST: connection.hostname, PGPORT: connection.port || "5432", PGDATABASE: decodeURIComponent(connection.pathname.slice(1)), PGUSER: decodeURIComponent(connection.username), PGPASSWORD: decodeURIComponent(connection.password), PGCONNECT_TIMEOUT: "10", ...(connection.searchParams.has("sslmode") ? { PGSSLMODE: connection.searchParams.get("sslmode")! } : {}) }
      const dump = spawnSync(join(bin, "pg_dump"), ["--format=custom", "--no-owner", "--no-acl", "--no-password", "--lock-wait-timeout=30s", "--file", filename], { env, windowsHide: true, encoding: "utf8", timeout: 30 * 60 * 1000 })
      if (dump.status !== 0) throw new Error(`pg_dump failed (exit ${dump.status}); backup is not verified.`)
      const verify = spawnSync(join(bin, "pg_restore"), ["--list", filename], { windowsHide: true, encoding: "utf8" })
      if (verify.status !== 0) throw new Error("pg_restore could not read the backup archive.")
      writeFileSync(`${filename}.json`, JSON.stringify({ database, sha256: digest(filename), createdAt: new Date().toISOString(), verified: true }), { flag: "wx", mode: 0o600 })
      console.log(`Verified backup: ${filename}`)
    }
    let backup = option("--backup-file") || ""
    if (writes) {
      if (!backup || !existsSync(backup) || !existsSync(`${backup}.json`)) throw new Error("A verified --backup-file is required.")
      backup = resolve(backup)
      const metadata = JSON.parse(readFileSync(`${backup}.json`, "utf8"))
      if (!metadata.verified || metadata.database !== database || metadata.sha256 !== digest(backup)) throw new Error("Backup identity or checksum mismatch.")
      if (Date.now() - Date.parse(metadata.createdAt) > 24 * 60 * 60 * 1000) throw new Error("Take a fresh backup (less than 24 hours old).")
    }
    await client.query(writes ? "BEGIN ISOLATION LEVEL REPEATABLE READ" : "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY")
    await client.query("SET LOCAL lock_timeout = '5s'")
    await client.query("SET LOCAL statement_timeout = '60s'")
    const changes: Change[] = []
    if (rollback) {
      const journal: Journal = JSON.parse(readFileSync(rollback, "utf8"))
      if (journal.version !== 1 || journal.database !== database) throw new Error("Rollback journal belongs to a different database or version.")
      changes.push(...journal.changes.map((change) => ({ ...change, before: change.after, after: change.before })))
    } else {
      for (const definition of definitions) {
        const result = await client.query(`SELECT ${[definition.pk, ...definition.columns].map(quote).join(", ")} FROM public.${quote(definition.table)}`)
        for (const row of result.rows) {
          for (const column of definition.columns) {
            const before = row[column]
            const after = migrateMedia(before)
            if (JSON.stringify(before) !== JSON.stringify(after)) changes.push({ table: definition.table, pk: definition.pk, id: row[definition.pk], column, json: definition.json.includes(column), before, after })
          }
        }
        console.log(`${definition.table}: ${result.rowCount} rows scanned; ${changes.filter((change) => change.table === definition.table).length} media fields to change`)
      }
      // Inspect the rest of the database without printing customer data or secrets.
      const columns = await client.query("SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND data_type IN ('text', 'character varying', 'json', 'jsonb', 'ARRAY')")
      for (const { table_name, column_name } of columns.rows) {
        if (definitions.some((d) => d.table === table_name && d.columns.includes(column_name))) continue
        const matches = await client.query(`SELECT count(*)::int AS count FROM public.${quote(table_name)} WHERE position($1 in ${quote(column_name)}::text) > 0`, [LEGACY_MEDIA_ORIGIN])
        if (matches.rows[0].count) console.log(`Outside migration scope (unchanged): ${table_name}.${column_name}: ${matches.rows[0].count} rows`)
      }
    }
    if (!writes) {
      await client.query("ROLLBACK")
      writeFileSync(join(directory, "dry-run.json"), JSON.stringify({ version: 1, database, changes }, null, 2), { mode: 0o600 })
      for (const change of changes) console.log(`Proposed field: ${change.table}.${change.column} (${change.pk}=${change.id})`)
      console.log(`DRY RUN: ${changes.length} media fields would change; no records modified.`)
      return
    }
    for (const change of changes) {
      const definition = definitions.find((item) => item.table === change.table && item.pk === change.pk && item.columns.includes(change.column))
      if (!definition || definition.json.includes(change.column) !== change.json) throw new Error("Journal contains a field outside the media allowlist.")
      const expected = rollback ? migrateMedia(change.after) : migrateMedia(change.before)
      if (JSON.stringify(expected) !== JSON.stringify(rollback ? change.before : change.after)) throw new Error("Journal contains a non-media change.")
    }
    const journalPath = join(directory, `${rollback ? "rollback" : "apply"}-${Date.now()}.json`)
    writeFileSync(journalPath, JSON.stringify({ version: 1, database, backup, changes } satisfies Journal, null, 2), { flag: "wx", mode: 0o600 })
    for (const change of changes) {
      const encode = (value: unknown) => change.json ? JSON.stringify(value) : value
      const cast = change.json ? "::jsonb" : "::text"
      const result = await client.query(`UPDATE public.${quote(change.table)} SET ${quote(change.column)} = $1${cast} WHERE ${quote(change.pk)} = $2 AND ${quote(change.column)} IS NOT DISTINCT FROM $3${cast}`, [encode(change.after), change.id, encode(change.before)])
      if (result.rowCount !== 1) throw new Error(`Concurrent edit detected in ${change.table}; transaction cancelled.`)
    }
    await client.query("COMMIT")
    console.log(`Committed ${changes.length} media fields. Reversal journal: ${journalPath}`)
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {})
    throw error
  } finally {
    await client.end()
  }
}

main().catch((error: unknown) => {
  // Never print query parameters, connection strings, or database record contents.
  console.error(error instanceof Error ? error.message.replace(/postgres(?:ql)?:\/\/\S+/g, "[redacted]") : "Migration failed")
  process.exitCode = 1
})
