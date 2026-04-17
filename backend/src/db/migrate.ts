import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import path from 'path'
import { config } from '../config'

function buildMigrationClient() {
  const url = config.databaseUrl
  const socketMatch = url.match(/^postgres(?:ql)?:\/\/([^:]+):([^@]+)@\/([^?]+)\?host=(.+)$/)

  if (socketMatch) {
    const [, username, password, database, host] = socketMatch
    return postgres({
      host,
      database,
      username,
      password: decodeURIComponent(password),
      max: 1,
    })
  }

  return postgres(url, { max: 1 })
}

export async function runMigrations(): Promise<void> {
  const migrationClient = buildMigrationClient()
  try {
    const db = drizzle(migrationClient)
    await migrate(db, { migrationsFolder: path.join(__dirname, '../../drizzle') })
    console.log('[DB] Migrations applied successfully')
  } finally {
    await migrationClient.end()
  }
}
