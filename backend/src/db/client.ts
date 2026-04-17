import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { config } from '../config'
import * as schema from './schema'

// postgres.js can't parse URLs without a host (Cloud SQL Unix socket).
// Detect that format and build a config object instead.
function buildClient() {
  const url = config.databaseUrl
  const socketMatch = url.match(/^postgres(?:ql)?:\/\/([^:]+):([^@]+)@\/([^?]+)\?host=(.+)$/)

  if (socketMatch) {
    const [, username, password, database, host] = socketMatch
    return postgres({
      host,
      database,
      username,
      password: decodeURIComponent(password),
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
    })
  }

  return postgres(url, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  })
}

export const db = drizzle(buildClient(), { schema })
