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

describe("projetos e tarefas no banco", () => {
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
        ('${owner}', 'owner@example.test', now()),
        ('${partner}', 'partner@example.test', now()),
        ('${outsider}', 'outsider@example.test', now());
    `);
    await db.exec(await readFile("supabase/migrations/20261224150000_households.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/20261224190000_projects.sql", "utf8"));
    await db.exec(`
      insert into public.households (id, name) values ('${household}', 'Casa'), ('${otherHousehold}', 'Outro');
      insert into public.household_members (household_id, user_id, role) values
        ('${household}', '${owner}', 'owner'),
        ('${household}', '${partner}', 'member'),
        ('${otherHousehold}', '${outsider}', 'owner');
    `);
  }, 30_000);

  afterAll(async () => {
    await db.close();
  });

  it("compartilha apenas no ambiente e exige vínculos coerentes", async () => {
    await authenticate(owner);
    const project = (await db.query<{ id: string }>(
      "insert into public.projects (household_id,name,type,budget) values ($1,'Projeto','home','999999999999.99') returning id",
      [household],
    )).rows[0].id;
    expect((await db.query<{ budget: string }>("select budget from public.project_list")).rows[0].budget).toBe("999999999999.99");
    const task = (await db.query<{ id: string }>(
      "insert into public.tasks (household_id,project_id,assigned_to,title,due_date) values ($1,$2,$3,'Tarefa','2026-12-31') returning id",
      [household, project, partner],
    )).rows[0].id;
    await expect(db.query(
      "insert into public.tasks (household_id,project_id,assigned_to,title) values ($1,$2,$3,'Inválida')",
      [household, project, outsider],
    )).rejects.toThrow();
    await expect(db.query("delete from public.projects where id=$1", [project])).rejects.toThrow();
    await expect(db.query("update public.tasks set household_id=$1 where id=$2", [otherHousehold, task])).rejects.toThrow();
    await expect(db.query(
      "insert into public.projects (household_id,name,type,budget) values ($1,'Inválido','home','NaN')",
      [household],
    )).rejects.toThrow();
    await expect(db.query(
      "insert into public.projects (household_id,name,type,start_date,target_date) values ($1,'Inválido','home','2026-12-31','2026-01-01')",
      [household],
    )).rejects.toThrow();

    await authenticate(partner);
    expect((await db.query("select id from public.projects")).rows).toHaveLength(1);
    expect((await db.query("update public.tasks set status='done' where id=$1 returning id", [task])).rows).toHaveLength(1);
    const secondProject = (await db.query<{ id: string }>(
      "insert into public.projects (household_id,name,type) values ($1,'Segundo','wedding') returning id", [household],
    )).rows[0].id;
    expect((await db.query("update public.tasks set project_id=$1 where id=$2 returning id", [secondProject, task])).rows).toHaveLength(1);
    expect((await db.query("update public.tasks set project_id=$1 where id=$2 returning id", [project, task])).rows).toHaveLength(1);

    await authenticate(outsider);
    expect((await db.query("select * from public.project_list")).rows).toHaveLength(0);
    expect((await db.query("select * from public.tasks")).rows).toHaveLength(0);
    expect((await db.query("update public.tasks set title='Roubo' where id=$1 returning id", [task])).rows).toHaveLength(0);
    expect((await db.query("delete from public.projects where id=$1 returning id", [project])).rows).toHaveLength(0);
    await expect(db.query(
      "insert into public.tasks (household_id,project_id,title) values ($1,$2,'Inválida')", [otherHousehold, project],
    )).rejects.toThrow();
    const outsiderProject = (await db.query<{ id: string }>(
      "insert into public.projects (household_id,name,type) values ($1,'Outro','home') returning id", [otherHousehold],
    )).rows[0].id;

    await authenticate(partner);
    await expect(db.query("update public.tasks set project_id=$1 where id=$2", [outsiderProject, task])).rejects.toThrow();
    expect((await db.query("delete from public.tasks where id=$1 returning id", [task])).rows).toHaveLength(1);
    expect((await db.query("delete from public.projects where id=$1 returning id", [project])).rows).toHaveLength(1);

    await db.exec("reset role; set role anon");
    await expect(db.query("select * from public.project_list")).rejects.toThrow();
    await expect(db.query("select * from public.tasks")).rejects.toThrow();
  });
});
