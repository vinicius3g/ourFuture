import { expect, test } from "@playwright/test";

test("pagina inicial apresenta a entrada da aplicacao", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Planejando nosso futuro, juntos." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Entrar" })).toBeVisible();
});

test("rotas privadas redirecionam usuario anonimo", async ({ page }) => {
  for (const path of ["/dashboard", "/financeiro", "/projetos", "/compras", "/metas", "/convidados", "/ambiente"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test("login permanece utilizável em tela estreita", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Entrar no Our Future" })).toBeVisible();
  await expect(page.getByLabel("E-mail")).toBeVisible();
  await expect(page.getByLabel("Senha")).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
