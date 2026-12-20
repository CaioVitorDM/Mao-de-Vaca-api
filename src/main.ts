import './load-env.js'
import 'reflect-metadata'
import { ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import helmet from 'helmet'
import { json, urlencoded } from 'express'
import { AppModule } from './app.module.js'
import { DB_POOL } from './database.js'
import { migrate } from './infrastructure/persistence/migrate.js'
import type { Pool } from 'pg'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false })
  app.use(helmet())
  app.use(json({ limit: '2mb' }))
  app.use(urlencoded({ extended: false, limit: '32kb' }))
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )
  app.enableShutdownHooks()
  await migrate(app.get<Pool>(DB_POOL))
  await app.listen(Number(process.env.PORT || 3000), '0.0.0.0')
}

void bootstrap().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
