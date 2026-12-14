import { expect, test } from "@playwright/test";

test("mobile search opens the full ranked list, keeps type filters and supports a second query", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("./");
  await page.getByRole("button", { name: "분야, 직무, 경로, 용어 검색" }).click();
  const dialog = page.getByRole("dialog", { name: /검색/ });
  const input = dialog.getByRole("textbox", { name: "검색어" });
  await input.fill("보안");
  await expect(dialog.locator(".search-count")).toHaveText(/개 결과 중/);
  const total = Number.parseInt(await dialog.locator(".search-count").innerText(), 10);
  expect(total).toBeGreaterThan(10);

  await input.press("Tab");
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("link", { name: "전체 결과 보기" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/search\/\?q=/);

  const main = page.getByRole("main");
  const results = main.getByRole("list", { name: "검색 결과" }).getByRole("link");
  await expect(results).toHaveCount(total);
  const types = main.getByRole("navigation", { name: "문서 유형" });
  await types.getByRole("link", { name: /^직무/ }).click();
  await expect(page).toHaveURL(/&type=role$/);
  await page.reload();
  await expect(types.getByRole("link", { name: /^직무/ })).toHaveAttribute("aria-current", "page");
  await expect(results.first()).toHaveAttribute("href", /\/careers\//);
  await expect(results.locator(".search-result-side").filter({ hasNotText: "직무" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  const query = main.getByRole("searchbox", { name: "통합 검색어" });
  await expect(query).toHaveValue("보안");
  await query.fill("보안관제 SIEM");
  await query.press("Enter");
  await expect(results.first()).toHaveAttribute("href", /\/careers\/soc-analyst\/$/);
  await expect(results.first().locator(".search-result-context")).toContainText("SIEM");
  await results.first().click();
  await expect(page).toHaveURL(/\/careers\/soc-analyst\/$/);
  await page.goBack();
  await expect(query).toHaveValue("보안관제 SIEM");
  await expect(types.getByRole("link", { name: /^직무/ })).toHaveAttribute("aria-current", "page");
});

test("a filtered search with no matches offers results from other types", async ({ page }) => {
  await page.goto("./search/?q=SIEM&type=field");
  const main = page.getByRole("main");
  await main.getByRole("link", { name: /다른 유형의 결과/ }).click();
  await expect(page).toHaveURL(/\/search\/\?q=SIEM$/);
  await expect(main.getByRole("list", { name: "검색 결과" }).getByRole("link").first()).toBeVisible();
});
