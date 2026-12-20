import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

// Environment variables supplied by the runtime take precedence over .env.
const file = resolve(process.cwd(), '.env')
if (existsSync(file)) process.loadEnvFile(file)
