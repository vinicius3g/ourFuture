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

describe("segurança financeira no banco", () => {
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
    await db.exec(await readFile("supabase/migrations/20261224170000_finance.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/20261224180000_finance_creator.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/20261227040000_dashboard_financial_summary.sql", "utf8"));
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

  it("isola contas e lançamentos pessoais, compartilhados e outros ambientes", async () => {
    await authenticate(owner);
    const accounts = await db.query<{ id: string; scope: string }>(
      "insert into public.financial_accounts (household_id, owner_id, scope, name) values ($1,$2,'personal','Pessoal'),($1,null,'shared','Compartilhada') returning id, scope",
      [household, owner],
    );
    const personal = accounts.rows.find((row) => row.scope === "personal")!.id;
    const shared = accounts.rows.find((row) => row.scope === "shared")!.id;
    await db.query(
      "insert into public.transactions (household_id, account_id, owner_id, scope, description, amount, type, occurred_at) values ($1,$2,$3,'personal','Privado','999999999999.99','income',now()),($1,$4,null,'shared','Comum','10.01','expense',now())",
      [household, personal, owner, shared],
    );
    const ownerHistory = await db.query<{ amount: string }>("select amount from public.transaction_history order by amount desc");
    expect(ownerHistory.rows.map((row) => row.amount)).toContain("999999999999.99");
    const privateTransaction = (await db.query<{ id: string }>(
      "select id from public.transactions where account_id = $1", [personal],
    )).rows[0].id;

    await authenticate(partner);
    expect((await db.query("select id from public.financial_accounts")).rows).toHaveLength(1);
    const visible = await db.query<{ description: string; created_by: string }>("select description, created_by from public.transaction_history");
    expect(visible.rows.map((row) => row.description)).toEqual(["Comum"]);
    expect(visible.rows[0].created_by).toBe(owner);
    await expect(db.query(
      "insert into public.transactions (household_id, account_id, owner_id, scope, description, amount, type, occurred_at) values ($1,$2,$3,'personal','Roubo','1.00','expense',now())",
      [household, personal, partner],
    )).rejects.toThrow();
    await expect(db.query(
      "insert into public.transactions (household_id, account_id, owner_id, scope, description, amount, type, occurred_at) values ($1,$2,null,'shared','Escopo errado','1.00','expense',now())",
      [household, personal],
    )).rejects.toThrow();
    await expect(db.query("update public.transactions set owner_id = $1", [partner])).rejects.toThrow();
    await expect(db.query("update public.transactions set household_id = $1", [otherHousehold])).rejects.toThrow();
    await expect(db.query("update public.transactions set created_by = $1", [partner])).rejects.toThrow();
    await expect(db.query(
      "insert into public.transactions (household_id, account_id, owner_id, scope, description, amount, type, occurred_at, created_by) values ($1,$2,null,'shared','Falso','1','expense',now(),$3)",
      [household, shared, owner],
    )).rejects.toThrow();
    expect((await db.query("update public.transactions set description='Acesso indevido' where id=$1 returning id", [privateTransaction])).rows).toHaveLength(0);
    expect((await db.query("delete from public.transactions where id=$1 returning id", [privateTransaction])).rows).toHaveLength(0);
    await expect(db.query(
      "insert into public.financial_accounts (household_id, owner_id, scope, name) values ($1,$2,'personal','Falsificada')",
      [household, owner],
    )).rejects.toThrow();
    await expect(db.query(
      "update public.transactions set account_id=$1 where account_id=$2", [personal, shared],
    )).rejects.toThrow();
    await expect(db.query(
      "insert into public.transactions (household_id, account_id, owner_id, scope, description, amount, type, occurred_at) values ($1,$2,null,'shared','Inválido','0','expense',now())",
      [household, shared],
    )).rejects.toThrow();
    await expect(db.query(
      "insert into public.transactions (household_id, account_id, owner_id, scope, description, amount, type, occurred_at) values ($1,$2,null,'shared','Inválido','NaN','expense',now())",
      [household, shared],
    )).rejects.toThrow();
    const updated = await db.query("update public.transactions set description='Atualizado' where account_id=$1 returning id", [shared]);
    expect(updated.rows).toHaveLength(1);
    expect((await db.query<{ created_by: string }>("select created_by from public.transaction_history where account_id=$1", [shared])).rows[0].created_by).toBe(owner);
    const deleted = await db.query("delete from public.transactions where account_id=$1 returning id", [shared]);
    expect(deleted.rows).toHaveLength(1);

    await authenticate(outsider);
    expect((await db.query("select * from public.financial_accounts")).rows).toHaveLength(0);
    expect((await db.query("select * from public.transaction_history")).rows).toHaveLength(0);
    await expect(db.query(
      "insert into public.transactions (household_id, account_id, owner_id, scope, description, amount, type, occurred_at) values ($1,$2,null,'shared','Outro ambiente','1','income',now())",
      [household, shared],
    )).rejects.toThrow();

    await db.exec("reset role");
    await expect(db.exec(await readFile("supabase/migrations/20261224180000_finance_creator.sql", "utf8")))
      .rejects.toThrow("Existing transactions require an explicit creator");
    await db.exec("reset role; set role anon");
    await expect(db.query("select * from public.transaction_history")).rejects.toThrow();
  });

  it("soma todos os lançamentos visíveis no período com precisão e respeita RLS", async () => {
    await authenticate(owner);
    const accounts = await db.query<{ id: string; scope: string }>(
      "insert into public.financial_accounts (household_id, owner_id, scope, name) values ($1,$2,'personal','Resumo pessoal'),($1,null,'shared','Resumo compartilhado') returning id, scope",
      [household, owner],
    );
    const personal = accounts.rows.find((row) => row.scope === "personal")!.id;
    const shared = accounts.rows.find((row) => row.scope === "shared")!.id;
    await db.query(
      `insert into public.transactions (household_id, account_id, owner_id, scope, description, amount, type, occurred_at)
       select $1,$2,null,'shared','Receita',999999999999.99,'income','2024-12-01 00:00:00+00'
       from generate_series(1,1001)`,
      [household, shared],
    );
    await db.query(
      `insert into public.transactions (household_id, account_id, owner_id, scope, description, amount, type, occurred_at)
       values ($1,$2,$3,'personal','Pessoal',1.01,'income','2024-12-31 23:59:59+00'),
              ($1,$4,null,'shared','Despesa',2.00,'expense','2024-12-15 00:00:00+00'),
              ($1,$4,null,'shared','Fora do mês',500.00,'income','2025-01-01 00:00:00+00')`,
      [household, personal, owner, shared],
    );
    const summary = async (id: string) => (await db.query<{ income: string; expenses: string; balance: string }>(
      "select * from public.dashboard_financial_summary($1,'2024-12-01 00:00:00+00','2025-01-01 00:00:00+00')", [id],
    )).rows[0];
    expect(await summary(household)).toEqual({
      income: "1000999999999991.00", expenses: "2.00", balance: "1000999999999989.00",
    });
    expect((await db.query(
      "select * from public.dashboard_financial_summary($1,'2024-12-15 00:00:00+00','2024-12-16 00:00:00+00')",
      [household],
    )).rows[0]).toEqual({ income: "0.00", expenses: "2.00", balance: "-2.00" });
    await expect(db.query(
      "select * from public.dashboard_financial_summary($1,'2024-12-01 00:00:00+00','2024-12-01 00:00:00+00')",
      [household],
    )).rejects.toThrow("Período ou ambiente inválido");
    await authenticate(partner);
    expect(await summary(household)).toEqual({
      income: "1000999999999989.99", expenses: "2.00", balance: "1000999999999987.99",
    });
    expect(await summary(otherHousehold)).toEqual({ income: "0.00", expenses: "0.00", balance: "0.00" });
    await authenticate(outsider);
    expect(await summary(household)).toEqual({ income: "0.00", expenses: "0.00", balance: "0.00" });
    await db.exec("reset role; set role anon");
    await expect(summary(household)).rejects.toThrow();
  });
});
