import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, QueryResultRow } from 'pg';
@Injectable() export class DatabaseService implements OnModuleDestroy {
  private readonly pool = new Pool({connectionString:process.env.DATABASE_URL,max:20,idleTimeoutMillis:30000,connectionTimeoutMillis:5000});
  query<T extends QueryResultRow>(text:string, params:unknown[]=[]): Promise<{rows:T[]}> { return this.pool.query<T>(text,params); }
  async onModuleDestroy(): Promise<void> { await this.pool.end(); }
}
