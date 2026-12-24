import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const owner = "10000000-0000-0000-0000-000000000001";
const partner = "10000000-0000-0000-0000-000000000002";
const outsider = "10000000-0000-0000-0000-000000000003";
const unverified = "10000000-0000-0000-0000-000000000004";
const secondOwner = "10000000-0000-0000-0000-000000000005";
const thirdOwner = "10000000-0000-0000-0000-000000000006";
let db: PGlite;

async function authenticate(userId: string) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
  await db.exec("set role authenticated");
}

describe("isolamento de households", () => {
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
        ('${outsider}', 'outsider@example.test', now()),
        ('${unverified}', 'pending@example.test', null),
        ('${secondOwner}', 'second-owner@example.test', now()),
        ('${thirdOwner}', 'third-owner@example.test', now());
    `);
    await db.exec(await readFile("supabase/migrations/20261224150000_households.sql", "utf8"));
  }, 30_000);

  afterAll(async () => {
    await db.close();
  });

  it("restringe leitura, escrita e aceite ao usuário autorizado", async () => {
    await authenticate(owner);
    const created = await db.query<{ id: string }>("select public.create_household('Casa') as id");
    const householdId = created.rows[0].id;
    await expect(db.query("select public.create_household('Outro')")).rejects.toThrow();
    const invite = await db.query<{ id: string }>(
      "select public.reserve_household_invitation('PARTNER@example.test') as id",
    );
    const inviteId = invite.rows[0].id;
    await expect(db.query("select public.reserve_household_invitation('other@example.test')")).rejects.toThrow();

    await authenticate(outsider);
    expect((await db.query("select * from public.households")).rows).toHaveLength(0);
    expect((await db.query("select * from public.household_members")).rows).toHaveLength(0);
    await expect(db.query("select * from public.household_invitations")).rejects.toThrow();
    await expect(db.query("select public.accept_household_invitation($1)", [inviteId])).rejects.toThrow();
    await expect(db.query("select public.cancel_household_invitation($1)", [inviteId])).rejects.toThrow();
    await expect(
      db.query("insert into public.household_members (household_id, user_id, role) values ($1, $2, 'owner')", [
        householdId,
        outsider,
      ]),
    ).rejects.toThrow();

    await authenticate(unverified);
    await expect(db.query("select public.accept_household_invitation($1)", [inviteId])).rejects.toThrow();
    await authenticate(partner);
    const accepted = await db.query<{ id: string }>(
      "select public.accept_household_invitation($1) as id",
      [inviteId],
    );
    expect(accepted.rows[0].id).toBe(householdId);
    expect((await db.query("select * from public.household_members")).rows).toHaveLength(2);
    await expect(db.query("select public.reserve_household_invitation('other@example.test')")).rejects.toThrow();
    await expect(db.query("update public.household_members set role = 'owner'")).rejects.toThrow();
    await expect(db.query("select public.accept_household_invitation($1)", [inviteId])).rejects.toThrow();

    await authenticate(owner);
    await expect(db.query("select public.reserve_household_invitation('other@example.test')")).rejects.toThrow();
  });

  it("não permite operações anônimas", async () => {
    await db.exec("reset role; set role anon");
    await expect(db.query("select * from public.households")).rejects.toThrow();
    await expect(db.query("select public.create_household('Casa')")).rejects.toThrow();
    await expect(db.query("select public.accept_household_invitation(gen_random_uuid())")).rejects.toThrow();
  });

  it("isola outros ambientes e rejeita convites expirados ou e-mail não confirmado", async () => {
    await authenticate(secondOwner);
    const created = await db.query<{ id: string }>("select public.create_household('Outro') as id");
    const invite = await db.query<{ id: string }>(
      "select public.reserve_household_invitation('pending@example.test') as id",
    );
    await authenticate(owner);
    expect((await db.query("select * from public.households where id = $1", [created.rows[0].id])).rows).toHaveLength(0);
    await expect(db.query("select public.cancel_household_invitation($1)", [invite.rows[0].id])).rejects.toThrow();

    await authenticate(unverified);
    await expect(db.query("select public.accept_household_invitation($1)", [invite.rows[0].id])).rejects.toThrow();
    await db.exec("reset role");
    await db.query("update auth.users set email_confirmed_at = now() where id = $1", [unverified]);
    await db.query("update public.household_invitations set expires_at = now() - interval '1 second' where id = $1", [
      invite.rows[0].id,
    ]);
    await authenticate(unverified);
    await expect(db.query("select public.accept_household_invitation($1)", [invite.rows[0].id])).rejects.toThrow();
  });

  it("permite ao responsável cancelar um convite não enviado", async () => {
    await authenticate(thirdOwner);
    await db.query("select public.create_household('Teste')");
    const invite = await db.query<{ id: string }>(
      "select public.reserve_household_invitation('partner@example.test') as id",
    );
    await expect(db.query("select public.cancel_household_invitation($1)", [invite.rows[0].id])).resolves.toBeDefined();
    await authenticate(partner);
    await expect(db.query("select public.accept_household_invitation($1)", [invite.rows[0].id])).rejects.toThrow();
  });
});
