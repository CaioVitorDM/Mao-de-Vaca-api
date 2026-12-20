import { Global, Inject, Injectable, Module, OnApplicationShutdown } from '@nestjs/common'
import { Pool } from 'pg'
import { databaseUrl } from './database-config.js'

export const DB_POOL = Symbol('DB_POOL')

@Injectable()
class DatabaseLifecycle implements OnApplicationShutdown {
  constructor(@Inject(DB_POOL) private readonly pool: Pool) {}
  async onApplicationShutdown() {
    await this.pool.end()
  }
}

@Global()
@Module({
  providers: [
    {
      provide: DB_POOL,
      useFactory: () => {
        return new Pool({ connectionString: databaseUrl(), max: 10 })
      },
    },
    DatabaseLifecycle,
  ],
  exports: [DB_POOL],
})
export class DatabaseModule {}
