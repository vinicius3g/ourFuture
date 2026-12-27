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

describe("compras, metas e contribuições no banco", () => {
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
    for (const migration of [
      "20261224150000_households.sql", "20261224170000_finance.sql",
      "20261224180000_finance_creator.sql", "20261224190000_projects.sql", "20261224200000_purchases_goals.sql",
      "20261226190000_fix_personal_goal_contributions_rls.sql",
    ]) await db.exec(await readFile(`supabase/migrations/${migration}`, "utf8"));
    await db.exec(`
      insert into public.households (id, name) values ('${household}', 'Casa'), ('${otherHousehold}', 'Outro');
      insert into public.household_members (household_id, user_id, role) values
        ('${household}', '${owner}', 'owner'), ('${household}', '${partner}', 'member'),
        ('${otherHousehold}', '${outsider}', 'owner');
    `);
  }, 30_000);

  afterAll(async () => { await db.close(); });

  it("isola metas e mantém contribuições imutáveis com justificativa na primeira ultrapassagem", async () => {
    await authenticate(owner);
    const goals = await db.query<{ id: string; scope: string }>(
      "insert into public.savings_goals (household_id,owner_id,scope,name,target_amount) values ($1,$2,'personal','Privada','10.00'),($1,null,'shared','Comum','10.00') returning id,scope",
      [household, owner],
    );
    const personal = goals.rows.find((goal) => goal.scope === "personal")!.id;
    const shared = goals.rows.find((goal) => goal.scope === "shared")!.id;
    await db.query("select public.add_goal_contribution($1,9.99,null)", [personal]);
    await expect(db.query("select public.add_goal_contribution($1,0.02,null)", [personal]))
      .rejects.toThrow("JUSTIFICATIVA_OBRIGATORIA");
    await expect(db.query("select public.update_savings_goal($1,'Privada','',9,null,null)", [personal]))
      .rejects.toThrow("JUSTIFICATIVA_OBRIGATORIA");
    expect((await db.query<{ current_amount: string }>("select current_amount from public.goal_list where id=$1", [personal])).rows[0].current_amount).toBe("9.99");
    await db.query("select public.add_goal_contribution($1,0.02,'Despesas revistas')", [personal]);
    await db.query("select public.add_goal_contribution($1,1,null)", [personal]);
    const goal = (await db.query<{ current_amount: string; over_target_reason: string }>(
      "select current_amount,over_target_reason from public.goal_list where id=$1", [personal],
    )).rows[0];
    expect(goal).toEqual({ current_amount: "11.01", over_target_reason: "Despesas revistas" });
    await db.query("select public.update_savings_goal($1,'Privada','',20,null,null)", [personal]);
    await db.query("select public.add_goal_contribution($1,10,null)", [personal]);
    await expect(db.query("update public.savings_goals set current_amount=0 where id=$1", [personal])).rejects.toThrow();
    await expect(db.query("insert into public.goal_contributions (household_id,goal_id,created_by,amount) values ($1,$2,$3,1)", [household, personal, owner])).rejects.toThrow();
    await expect(db.query("delete from public.goal_contributions where goal_id=$1", [personal])).rejects.toThrow();
    await expect(db.query("select public.add_goal_contribution($1,-1,null)", [personal])).rejects.toThrow("DADOS_INVALIDOS");
    await expect(db.query("select public.add_goal_contribution($1,0.001,null)", [personal])).rejects.toThrow("DADOS_INVALIDOS");
    await expect(db.query("select public.add_goal_contribution($1,'NaN'::numeric,null)", [personal])).rejects.toThrow("DADOS_INVALIDOS");
    await expect(db.query(
      "insert into public.savings_goals (household_id,owner_id,created_by,scope,name,target_amount) values ($1,$2,$3,'personal','Falsa',1)",
      [household, owner, partner],
    )).rejects.toThrow();

    await authenticate(partner);
    expect((await db.query("select id from public.goal_list")).rows).toHaveLength(1);
    expect((await db.query("select id from public.goal_contribution_list")).rows).toHaveLength(0);
    await expect(db.query("select public.add_goal_contribution($1,1,null)", [personal])).rejects.toThrow("META_INDISPONIVEL");
    await db.query("select public.add_goal_contribution($1,5,null)", [shared]);
    await expect(db.query("select public.update_savings_goal($1,'Comum','',4,null,null)", [shared])).rejects.toThrow("JUSTIFICATIVA_OBRIGATORIA");
    await db.query("select public.update_savings_goal($1,'Comum','',4,null,'Replanejamento')", [shared]);
    expect((await db.query<{ over_target_reason: string }>("select over_target_reason from public.goal_list where id=$1", [shared])).rows[0].over_target_reason).toBe("Replanejamento");

    await authenticate(outsider);
    expect((await db.query("select id from public.goal_list")).rows).toHaveLength(0);
    expect((await db.query("select id from public.goal_contribution_list")).rows).toHaveLength(0);
    await expect(db.query("select public.add_goal_contribution($1,1,null)", [shared])).rejects.toThrow("META_INDISPONIVEL");

    await authenticate(owner);
    expect((await db.query("delete from public.savings_goals where id=$1 returning id", [personal])).rows).toHaveLength(1);
    expect((await db.query("select id from public.goal_contribution_list where goal_id=$1", [personal])).rows).toHaveLength(0);
  });

  it("compartilha compras só no ambiente e impede vínculos externos", async () => {
    await authenticate(outsider);
    const otherProject = (await db.query<{ id: string }>(
      "insert into public.projects (household_id,name,type) values ($1,'Outro','home') returning id", [otherHousehold],
    )).rows[0].id;
    await authenticate(owner);
    const project = (await db.query<{ id: string }>(
      "insert into public.projects (household_id,name,type) values ($1,'Casa','home') returning id", [household],
    )).rows[0].id;
    const purchase = (await db.query<{ id: string }>(
      "insert into public.purchases (household_id,project_id,name,estimated_price) values ($1,$2,'Mesa',999999999999.99) returning id",
      [household, project],
    )).rows[0].id;
    expect((await db.query<{ estimated_price: string }>("select estimated_price from public.purchase_list where id=$1", [purchase])).rows[0].estimated_price).toBe("999999999999.99");
    await expect(db.query("update public.purchases set project_id=$1 where id=$2", [otherProject, purchase])).rejects.toThrow();
    await expect(db.query("delete from public.projects where id=$1", [project])).rejects.toThrow();
    await expect(db.query("update public.purchases set household_id=$1 where id=$2", [otherHousehold, purchase])).rejects.toThrow();
    await authenticate(partner);
    expect((await db.query("select id from public.purchase_list where id=$1", [purchase])).rows).toHaveLength(1);
    expect((await db.query("update public.purchases set status='purchased' where id=$1 returning id", [purchase])).rows).toHaveLength(1);
    await authenticate(outsider);
    expect((await db.query("select id from public.purchase_list where id=$1", [purchase])).rows).toHaveLength(0);
    expect((await db.query("delete from public.purchases where id=$1 returning id", [purchase])).rows).toHaveLength(0);
    await db.exec("reset role; set role anon");
    await expect(db.query("select * from public.goal_list")).rejects.toThrow();
    await expect(db.query("select * from public.purchase_list")).rejects.toThrow();
    await expect(db.query("select public.add_goal_contribution(gen_random_uuid(),1,null)")).rejects.toThrow();
  });
});
