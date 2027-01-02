import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const owner = "10000000-0000-4000-8000-000000000001";
const partner = "10000000-0000-4000-8000-000000000002";
const outsider = "10000000-0000-4000-8000-000000000003";
const household = "20000000-0000-4000-8000-000000000001";
const otherHousehold = "20000000-0000-4000-8000-000000000002";
let db: PGlite;

async function authenticate(userId: string) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
  await db.exec("set role authenticated");
}

describe("lista de convidados no banco", () => {
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      grant usage on schema auth to authenticated, anon;
      grant execute on function auth.uid() to authenticated, anon;
      insert into auth.users values
        ('${owner}', 'owner@example.test', now()), ('${partner}', 'partner@example.test', now()),
        ('${outsider}', 'outsider@example.test', now());
    `);
    for (const migration of ["20261224150000_households.sql", "20270102170000_wedding_guests.sql"]) {
      await db.exec(await readFile(`supabase/migrations/${migration}`, "utf8"));
    }
    await db.exec(`
      insert into public.households (id, name) values ('${household}', 'Casa'), ('${otherHousehold}', 'Outro');
      insert into public.household_members (household_id, user_id, role) values
        ('${household}', '${owner}', 'owner'), ('${household}', '${partner}', 'member'),
        ('${otherHousehold}', '${outsider}', 'owner');
    `);
  }, 30_000);

  afterAll(async () => { await db.close(); });

  it("compartilha convidados só entre membros e permite apenas adicionar e excluir", async () => {
    await authenticate(owner);
    const guest = (await db.query<{ id: string }>(
      "insert into public.wedding_guests (household_id,name,side,companions) values ($1,'Ana','bride',2) returning id", [household],
    )).rows[0].id;
    await expect(db.query("insert into public.wedding_guests (household_id,name) values ($1,'Intruso')", [otherHousehold])).rejects.toThrow();
    await expect(db.query("insert into public.wedding_guests (household_id,name,companions) values ($1,'Muitos',21)", [household])).rejects.toThrow();
    await expect(db.query("insert into public.wedding_guests (household_id,name) values ($1,'   ')", [household])).rejects.toThrow();
    await expect(db.query("update public.wedding_guests set name='Outro' where id=$1", [guest])).rejects.toThrow();
    await expect(db.query("update public.wedding_guests set household_id=$1 where id=$2", [otherHousehold, guest])).rejects.toThrow();

    await authenticate(outsider);
    expect((await db.query("select id from public.wedding_guests")).rows).toHaveLength(0);
    expect((await db.query("delete from public.wedding_guests where id=$1 returning id", [guest])).rows).toHaveLength(0);

    await authenticate(partner);
    expect((await db.query("select id from public.wedding_guests where id=$1", [guest])).rows).toHaveLength(1);
    expect((await db.query("delete from public.wedding_guests where id=$1 returning id", [guest])).rows).toHaveLength(1);

    await db.exec("reset role; set role anon");
    await expect(db.query("select * from public.wedding_guests")).rejects.toThrow();
  });
});
