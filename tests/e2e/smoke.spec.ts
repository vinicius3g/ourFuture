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

test("PWA expõe manifesto, service worker e ícones instaláveis", async ({ request }) => {
  const manifestResponse = await request.get("/manifest.webmanifest");
  expect(manifestResponse.ok()).toBeTruthy();
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({
    name: "Our Future",
    short_name: "Our Future",
    start_url: "/dashboard",
    display: "standalone",
    theme_color: "#276749",
  });
  expect(manifest.icons).toEqual(expect.arrayContaining([
    expect.objectContaining({ src: "/icons/pwa-192.png", sizes: "192x192" }),
    expect.objectContaining({ src: "/icons/pwa-512.png", sizes: "512x512" }),
    expect.objectContaining({ src: "/icons/pwa-maskable-512.png", purpose: "maskable" }),
  ]));
  for (const path of ["/sw.js", "/icons/pwa-192.png", "/icons/pwa-512.png", "/icons/pwa-maskable-512.png", "/icons/apple-touch-icon.png"]) {
    expect((await request.get(path)).ok(), path).toBeTruthy();
  }
});
