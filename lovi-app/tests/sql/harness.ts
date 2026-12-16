// Ejecuta las migraciones reales de supabase/migrations sobre PostgreSQL (PGlite) con un
// entorno mínimo que imita a Supabase: roles anon/authenticated, auth.uid(), storage y publicación.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

const root = path.resolve(__dirname, '..', '..');

const SUPABASE_STUB = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
                  (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid
$$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
create schema extensions;
grant usage on schema extensions to anon, authenticated;
create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean default false,
  file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id),
  name text not null, owner uuid, created_at timestamptz default now(), unique (bucket_id, name));
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language plpgsql as $$
declare _parts text[];
begin
  select string_to_array(name, '/') into _parts;
  return _parts[1:array_length(_parts,1)-1];
end $$;
grant usage on schema storage to anon, authenticated;
grant select, insert, delete on storage.objects to authenticated;
grant select on storage.buckets to authenticated;
create publication supabase_realtime;
`;

export interface Db {
  pg: PGlite;
  as(uid: string | null): Promise<void>;
  q<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  one<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T>;
  rpc<T = unknown>(fn: string, args?: Record<string, unknown>): Promise<T>;
  newUser(email?: string): Promise<string>;
  fail(sql: string, params?: unknown[]): Promise<string>;
  rpcFail(fn: string, args?: Record<string, unknown>): Promise<string>;
}

export function migrationFiles(): string[] {
  const dir = path.join(root, 'supabase', 'migrations');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort().map((f) => path.join(dir, f));
}

export async function createDb(): Promise<Db> {
  const pg = await PGlite.create({ extensions: { pgcrypto } });
  await pg.exec(SUPABASE_STUB);
  for (const file of migrationFiles()) {
    try {
      await pg.exec(fs.readFileSync(file, 'utf8'));
    } catch (e) {
      throw new Error(`Fallo al aplicar ${path.basename(file)}: ${(e as Error).message}`);
    }
  }

  const db: Db = {
    pg,
    async as(uid) {
      await pg.exec('reset role');
      if (uid) {
        await pg.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid]);
        await pg.exec('set role authenticated');
      } else {
        await pg.query(`select set_config('request.jwt.claim.sub', '', false)`);
      }
    },
    async q(sql, params) {
      const r = await pg.query(sql, params as never[]);
      return r.rows as never;
    },
    async one(sql, params) {
      const rows = await db.q(sql, params);
      if (rows.length !== 1) throw new Error(`Se esperaba 1 fila y hay ${rows.length}: ${sql}`);
      return rows[0] as never;
    },
    async rpc(fn, args = {}) {
      const keys = Object.keys(args);
      const call = `select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`;
      const rows = await db.q<{ r: unknown }>(call, keys.map((k) => args[k]));
      return rows[0]?.r as never;
    },
    async newUser(email) {
      const id = randomUUID();
      await pg.exec('reset role');
      await pg.query('insert into auth.users (id, email) values ($1, $2)', [id, email ?? `${id}@ejemplo.test`]);
      return id;
    },
    async fail(sql, params) {
      try {
        await pg.query(sql, params as never[]);
      } catch (e) {
        return (e as Error).message;
      }
      throw new Error(`Se esperaba un error: ${sql}`);
    },
    async rpcFail(fn, args = {}) {
      try {
        await db.rpc(fn, args);
      } catch (e) {
        return (e as Error).message;
      }
      throw new Error(`Se esperaba un error en ${fn}`);
    },
  };
  return db;
}
