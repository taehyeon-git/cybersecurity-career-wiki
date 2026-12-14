import { expect, test } from "@playwright/test";

test("a mobile reader can go from role overview to application practice and dated sources", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("./careers/soc-analyst/");
  const overview = page.getByRole("region", { name: "직무 한눈에 보기" });
  await expect(overview).toContainText("교대 인계");
  await expect(overview).toContainText("사건 티켓");
  await overview.getByRole("link", { name: "지원 준비 예시" }).click();
  await expect(page.locator("#application-heading")).toBeInViewport();
  await expect(page.locator("#application-guide")).toContainText("면접 연습 질문");
  await page.locator("#application-guide a").click();
  await expect(page.locator("#source-heading")).toBeInViewport();
  await expect(page.locator("#references .source-status").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
