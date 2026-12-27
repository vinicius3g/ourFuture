import { expect, test } from "@playwright/test";

test("pagina inicial apresenta a entrada da aplicacao", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Planejando nosso futuro, juntos." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Entrar" })).toBeVisible();
});

test("rotas privadas redirecionam usuario anonimo", async ({ page }) => {
  for (const path of ["/dashboard", "/financeiro", "/projetos", "/compras", "/metas", "/ambiente"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
});
