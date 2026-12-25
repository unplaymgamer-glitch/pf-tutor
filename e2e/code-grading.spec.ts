import { test, expect, type Page } from "@playwright/test";

// "Write the code" questions are checked by running the student's program against the question's test cases.
async function openTask(page: Page, path: string, prompt: string) {
  await page.goto(path, { waitUntil: "networkidle" });
  const more = page.getByRole("button", { name: /more questions/ });
  if (await more.count()) await more.click();
  const card = page.locator("li.box", { hasText: prompt }).filter({ has: page.getByRole("button", { name: /Write and check your code|Close the editor/ }) }).first();
  await card.getByRole("button", { name: /Write and check your code/ }).click();
  await card.locator(".cm-content").waitFor();
  return card;
}
const type = async (page: Page, card: ReturnType<Page["locator"]>, code: string) => {
  await card.locator(".cm-content").click();
  await page.keyboard.press("Control+A");
  await page.keyboard.insertText(code);
};
const program = (body: string) => `#include <iostream>\nusing namespace std;\nint main() {\n${body}\nreturn 0;\n}\n`;

test("wrong code fails with expected and real output, correct code passes", async ({ page }) => {
  const card = await openTask(page, "/week-3/for-loop", "prints the sum 1 + 2");
  await type(page, card, program("int n; cin >> n; cout << n << endl;"));
  await card.getByRole("button", { name: /Check my code/ }).click();
  await expect(card.getByText("1 of 3 tests passed", { exact: false })).toBeVisible({ timeout: 60_000 });
  await expect(card.getByText("Expected output").first()).toBeVisible();

  await type(page, card, program('int n, s = 0; cout << "Enter n: "; cin >> n; for (int i = 1; i <= n; i++) s += i; cout << s << endl;'));
  await card.getByRole("button", { name: /Check my code/ }).click();
  await expect(card.getByText("All 3 tests passed", { exact: false })).toBeVisible({ timeout: 60_000 });
});

test("a fragment question runs inside its hidden main()", async ({ page }) => {
  const card = await openTask(page, "/week-5/series-and-sequences", "first n odd numbers");
  await type(page, card, 'for (int i = 1; i <= n; i++) cout << 2 * i - 1 << " ";');
  await card.getByRole("button", { name: /Check my code/ }).click();
  await expect(card.getByText("All 2 tests passed", { exact: false })).toBeVisible({ timeout: 60_000 });
});

test("full compiler: structures and files are graded", async ({ page }) => {
  test.skip(!process.env.PW_FULL, "downloads the 60 MB compiler; run with PW_FULL=1");
  test.setTimeout(600_000);
  const card = await openTask(page, "/week-14/why-files", "writes your city name");
  await type(page, card, '#include <iostream>\n#include <fstream>\n#include <string>\nusing namespace std;\nint main() {\nofstream o("city.txt"); o << "Lahore"; o.close();\nifstream i("city.txt"); string c; i >> c; cout << c;\nreturn 0;\n}\n');
  await card.getByRole("button", { name: /Check my code/ }).click();
  await card.getByRole("button", { name: /Download the compiler/ }).click();
  await expect(card.getByRole("button", { name: /Check my code/ })).toBeEnabled({ timeout: 400_000 });
  await card.getByRole("button", { name: /Check my code/ }).click();
  await expect(card.getByText("All 1 tests passed", { exact: false })).toBeVisible({ timeout: 120_000 });
});
