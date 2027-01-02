import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

test.use({ trace: "off", screenshot: "off", video: "off" });

test("fluxos autenticados e isolamento em ambiente de teste autorizado", async ({ page }) => {
  test.skip(process.env.OUR_FUTURE_E2E_TEST !== "1", "Exige autorização explícita e projeto de teste.");
  test.setTimeout(180_000);
  loadEnvConfig(process.cwd());
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const expectedRef = process.env.OUR_FUTURE_E2E_PROJECT_REF;
  if (!url || !publicKey || !serviceKey || !expectedRef) {
    throw new Error("Configuração de teste incompleta.");
  }
  const target = new URL(url);
  if (target.protocol !== "https:" || target.hostname !== `${expectedRef}.supabase.co`) {
    throw new Error("O projeto configurado não corresponde ao destino de teste autorizado.");
  }

  const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
  const admin = createClient(url, serviceKey, options);
  const users: string[] = [];
  const households: string[] = [];
  const suffix = randomUUID();
  const password = `${randomUUID()}Aa1!`;
  const ownerEmail = `e2e-owner-${suffix}@example.test`;
  const partnerEmail = `e2e-partner-${suffix}@example.test`;
  const outsiderEmail = `e2e-outsider-${suffix}@example.test`;
  const clients: SupabaseClient[] = [];

  async function createUser(email: string) {
    const result = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (result.error || !result.data.user) throw new Error(`Falha ao criar usuário de teste: ${result.error?.code ?? "resposta inválida"}`);
    users.push(result.data.user.id);
    const client = createClient(url!, publicKey!, options);
    clients.push(client);
    const login = await client.auth.signInWithPassword({ email, password });
    if (login.error) throw new Error(`Falha ao autenticar usuário de teste: ${login.error.code ?? "erro"}`);
    return { client, id: result.data.user.id };
  }

  async function createHousehold(client: SupabaseClient) {
    const result = await client.rpc("create_household", { household_name: `E2E ${suffix}` });
    if (result.error || typeof result.data !== "string") {
      throw new Error(`Falha ao criar ambiente de teste: ${result.error?.code ?? "resposta inválida"}`);
    }
    households.push(result.data);
    return result.data;
  }

  try {
    const owner = await createUser(ownerEmail);
    const partner = await createUser(partnerEmail);
    const outsider = await createUser(outsiderEmail);
    const household = await createHousehold(owner.client);
    await createHousehold(outsider.client);
    const membership = await admin.from("household_members").insert({
      household_id: household, user_id: partner.id, role: "member",
    });
    if (membership.error) throw new Error(`Falha ao preparar membro de teste: ${membership.error.code}`);

    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/login");
    await page.getByLabel("E-mail").fill(ownerEmail);
    await page.evaluate((value) => {
      const input = document.querySelector<HTMLInputElement>('input[type="password"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      if (!input || !setter) throw new Error("Campo de senha indisponível.");
      setter.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }, password);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.locator("main").getByRole("alert")).toHaveCount(0);

    await page.goto("/financeiro");
    const accounts = page.locator("section").filter({ has: page.getByRole("heading", { name: "Contas", exact: true }) });
    await accounts.getByLabel("Nome da conta").fill("E2E pessoal");
    await accounts.getByRole("button", { name: "Criar conta" }).click();
    await expect(accounts.getByRole("status")).toHaveText("Conta criada.");
    const transaction = page.locator("section").filter({ has: page.getByRole("heading", { name: "Novo lançamento" }) });
    await expect(transaction.getByLabel("Conta")).toContainText("E2E pessoal");
    await transaction.getByLabel("Descrição").fill("E2E receita pessoal");
    await transaction.getByLabel("Valor").fill("100,00");
    await transaction.getByLabel("Tipo").selectOption("income");
    await transaction.getByLabel("Data").fill(new Date().toISOString().slice(0, 10));
    await transaction.getByRole("button", { name: "Adicionar lançamento" }).click();
    await expect(transaction.getByRole("status")).toHaveText("Lançamento criado.");

    await accounts.getByLabel("Nome da conta").fill("E2E compartilhada");
    await accounts.getByLabel("Visibilidade").selectOption("shared");
    await accounts.getByRole("button", { name: "Criar conta" }).click();
    await expect(accounts.getByRole("status")).toHaveText("Conta criada.");
    await expect(transaction.getByLabel("Conta")).toContainText("E2E compartilhada");
    await transaction.getByLabel("Conta").selectOption({ label: "E2E compartilhada — compartilhada" });
    await transaction.getByLabel("Descrição").fill("E2E despesa compartilhada");
    await transaction.getByLabel("Valor").fill("25,00");
    await transaction.getByLabel("Tipo").selectOption("expense");
    await transaction.getByLabel("Data").fill(new Date().toISOString().slice(0, 10));
    await transaction.getByRole("button", { name: "Adicionar lançamento" }).click();
    await expect(transaction.getByRole("status")).toHaveText("Lançamento criado.");

    await page.goto("/projetos");
    await page.getByLabel("Nome", { exact: true }).fill("E2E projeto");
    await page.getByRole("button", { name: "Criar projeto" }).click();
    await expect(page.getByRole("status")).toHaveText("Projeto criado.");
    await page.getByRole("link", { name: "E2E projeto" }).click();
    const projectUrl = page.url();
    await page.getByLabel("Título").fill("E2E tarefa");
    await page.getByRole("button", { name: "Criar tarefa" }).click();
    await expect(page.getByRole("status")).toHaveText("Tarefa criada.");

    await page.goto("/compras");
    await page.getByLabel("Nome", { exact: true }).fill("E2E compra");
    await page.getByRole("button", { name: "Criar compra" }).click();
    await expect(page.getByRole("status")).toHaveText("Compra criada.");

    await page.goto("/convidados");
    await page.getByLabel("Nome", { exact: true }).fill("E2E convidado");
    await page.getByLabel("Lado").selectOption("bride");
    await page.getByLabel("Acompanhantes").fill("2");
    await page.getByRole("button", { name: "Adicionar convidado" }).click();
    await expect(page.getByRole("status")).toHaveText("Convidado adicionado.");
    await expect(page.getByText("1 convite · 3 pessoas")).toBeVisible();
    await page.getByLabel("Nome", { exact: true }).fill("E2E convidado removido");
    await page.getByRole("button", { name: "Adicionar convidado" }).click();
    await expect(page.getByText("2 convites · 4 pessoas")).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Excluir E2E convidado removido" }).click();
    await expect(page.getByText("1 convite · 3 pessoas")).toBeVisible();
    await expect(page.getByText("E2E convidado removido")).toHaveCount(0);

    await page.goto("/metas");
    await page.getByLabel("Nome", { exact: true }).fill("E2E meta pessoal");
    await page.getByLabel("Valor desejado").fill("200,00");
    await page.getByRole("button", { name: "Criar meta" }).click();
    await expect(page.getByRole("status")).toHaveText("Meta criada.");
    await page.getByRole("link", { name: "E2E meta pessoal" }).click();
    const goalUrl = page.url();

    const privateGoal = await owner.client.from("goal_list").select("id")
      .eq("household_id", household).eq("name", "E2E meta pessoal").single();
    expect(privateGoal.error).toBeNull();
    expect(privateGoal.data).not.toBeNull();
    const privateContribution = await owner.client.rpc("add_goal_contribution", {
      p_goal_id: privateGoal.data!.id, p_amount: "10.00", p_justification: null,
    });
    expect(privateContribution.error).toBeNull();
    const sharedGoal = await owner.client.from("savings_goals").insert({
      household_id: household, owner_id: null, scope: "shared", name: "E2E meta compartilhada", target_amount: "200.00",
    }).select("id").single();
    expect(sharedGoal.error).toBeNull();
    expect(sharedGoal.data).not.toBeNull();
    const sharedContribution = await owner.client.rpc("add_goal_contribution", {
      p_goal_id: sharedGoal.data!.id, p_amount: "20.00", p_justification: null,
    });
    expect(sharedContribution.error).toBeNull();

    await page.goto("/dashboard");
    await expect(page.getByText("R$ 75,00")).toBeVisible();
    await expect(page.getByText("E2E projeto")).toBeVisible();
    await expect(page.getByText("E2E tarefa")).toBeVisible();
    await expect(page.getByText("E2E compra")).toBeVisible();
    await expect(page.getByText("E2E meta pessoal")).toBeVisible();
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 720 });
      for (const path of ["/dashboard", "/financeiro", "/projetos", projectUrl, "/compras", "/metas", goalUrl, "/convidados", "/ambiente"]) {
        await page.goto(path);
        await expect(page.getByText(/^Carregando/)).toHaveCount(0);
        await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
        await expect(page.locator("main").locator("h1")).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} em ${width}px`).toBeLessThanOrEqual(width);
      }
    }

    const partnerHistory = await partner.client.from("transaction_history").select("description").eq("household_id", household);
    expect(partnerHistory.error).toBeNull();
    expect(partnerHistory.data?.map((row) => row.description)).toEqual(["E2E despesa compartilhada"]);
    const partnerGoals = await partner.client.from("goal_list").select("name").eq("household_id", household);
    expect(partnerGoals.error).toBeNull();
    expect(partnerGoals.data).toEqual([{ name: "E2E meta compartilhada" }]);
    const partnerContributions = await partner.client.from("goal_contribution_list").select("goal_id").eq("household_id", household);
    expect(partnerContributions.error).toBeNull();
    expect(partnerContributions.data).toEqual([{ goal_id: sharedGoal.data!.id }]);
    const forbiddenUpdate = await partner.client.from("transactions").update({ household_id: household })
      .eq("household_id", household).select("id");
    expect(forbiddenUpdate.error?.code).toBe("42501");
    const outsideProjects = await outsider.client.from("projects").select("id").eq("household_id", household);
    expect(outsideProjects.error).toBeNull();
    expect(outsideProjects.data).toEqual([]);
    const start = new Date();
    const summary = await partner.client.rpc("dashboard_financial_summary", {
      p_household_id: household,
      p_start: new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1)).toISOString(),
      p_end: new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1)).toISOString(),
    }).single();
    expect(summary.error).toBeNull();
    expect(summary.data).toEqual({ income: "0.00", expenses: "25.00", balance: "-25.00" });

    await page.goto("/ambiente");
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel("E-mail").fill(partnerEmail);
    await page.evaluate((value) => {
      const input = document.querySelector<HTMLInputElement>('input[type="password"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      if (!input || !setter) throw new Error("Campo de senha indisponível.");
      setter.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }, password);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText("R$ -25,00")).toBeVisible();
    await expect(page.getByText("E2E meta compartilhada")).toBeVisible();
    await expect(page.getByText("E2E meta pessoal")).toHaveCount(0);
  } finally {
    const failures: string[] = [];
    for (const client of clients) {
      const result = await client.auth.signOut();
      if (result.error) failures.push("encerrar sessão");
    }
    for (const household of households) {
      for (const table of ["wedding_guests", "goal_contributions", "savings_goals", "purchases", "tasks", "projects", "transactions", "financial_accounts", "household_invitations", "household_members"]) {
        const result = await admin.from(table).delete().eq("household_id", household);
        if (result.error) failures.push(`limpar ${table}: ${result.error.code}`);
      }
      const result = await admin.from("households").delete().eq("id", household);
      if (result.error) failures.push(`limpar ambiente: ${result.error.code}`);
    }
    for (const id of users) {
      const result = await admin.auth.admin.deleteUser(id);
      if (result.error) failures.push(`remover usuário de teste: ${result.error.code ?? "erro"}`);
    }
    if (failures.length) throw new Error(`Falha na limpeza de dados de teste: ${failures.join("; ")}`);
  }
});
