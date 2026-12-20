import { Global, Inject, Injectable, Module, OnApplicationShutdown } from '@nestjs/common'
import { Pool } from 'pg'

export const DB_POOL = Symbol('DB_POOL')

@Injectable()
class DatabaseLifecycle implements OnApplicationShutdown {
  constructor(@Inject(DB_POOL) private readonly pool: Pool) {}
  async onApplicationShutdown() { await this.pool.end() }
}

@Global()
@Module({
  providers: [{
    provide: DB_POOL,
    useFactory: () => {
      if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required')
      return new Pool({ connectionString: process.env.DATABASE_URL, max: 10 })
    },
  }, DatabaseLifecycle],
  exports: [DB_POOL],
})
export class DatabaseModule {}
