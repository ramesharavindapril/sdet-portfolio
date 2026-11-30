import {expect, test, type Page} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function enableNarration(page: Page) {
  await page.route("**/assets/media.json", route => route.fulfill({json: {audio: ["hero", "work"]}}));
  const sampleRate = 8000;
  const samples = Buffer.alloc(sampleRate * 20 * 2);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(samples.length + 36, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(samples.length, 40);
  await page.route("**/assets/audio/*.mp3", route => route.fulfill({
    contentType: "audio/wav", body: Buffer.concat([header, samples])
  }));
}

test("missing narration is disabled and transcripts are readable", async ({page}) => {
  await page.route("**/assets/media.json", route => route.fulfill({json: {audio: []}}));
  const errors: string[] = [];
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("./");
  await expect(page.getByRole("button", {name: /Audio coming soon/})).toHaveCount(7);
  await expect(page.getByRole("button", {name: "Guided tour"})).toBeDisabled();
  await page.getByText("Transcript", {exact: true}).first().click();
  await expect(page.locator('[data-narration="hero"] details p')).toBeVisible();
  expect(errors).toEqual([]);
});

test("only the selected narration plays", async ({page}) => {
  await enableNarration(page);
  await page.goto("./");
  const intro = page.locator('[data-narration="hero"] button');
  const work = page.locator('[data-narration="work"] button');
  await intro.click();
  await expect(intro).toHaveText("Pause narration");
  await work.click();
  await expect(work).toHaveText("Pause narration");
  await expect(intro).toHaveText("▶ Listen (~25s)");
});

test("guided tour can pause, resume, skip and stop", async ({page}) => {
  await enableNarration(page);
  await page.goto("./");
  await page.getByRole("button", {name: "Guided tour"}).click();
  await expect(page.locator("#tour-status")).toContainText("Introduction");
  await page.locator("#tour-pause").click();
  await expect(page.locator("#tour-pause")).toHaveText("Resume");
  await page.locator("#tour-pause").click();
  await expect(page.locator("#tour-pause")).toHaveText("Pause");
  await page.locator("#tour-skip").click();
  await expect(page.locator("#tour-status")).toContainText("StreamGuard");
  await page.locator("#tour-stop").click();
  await expect(page.locator("#tour-controls")).toBeHidden();
  await expect(page.getByRole("button", {name: "Guided tour"})).toBeFocused();
});

test("portrait starts the spoken intro, traps focus, and stops on Escape", async ({page}) => {
  await page.addInitScript(() => {
    const mock = {
      speak(utterance: SpeechSynthesisUtterance) {
        document.documentElement.dataset.spoken = utterance.text;
        utterance.onstart?.(new Event("start") as SpeechSynthesisEvent);
      },
      cancel() { delete document.documentElement.dataset.spoken; }
    };
    Object.defineProperty(window, "speechSynthesis", {value: mock});
  });
  await page.route("**/assets/media.json", route => route.fulfill({json: {intro: false, audio: []}}));
  await page.goto("./");
  const trigger = page.getByRole("button", {name: "Meet Ramesh"});
  await trigger.click();
  const dialog = page.getByRole("dialog", {name: "Meet Ramesh"});
  await expect(dialog.getByText("Speaking · Browser voice")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-spoken", /Playwright.*StreamGuard.*Codex/);
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", {name: "Stop speaking"})).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", {name: "Close"})).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator("html")).not.toHaveAttribute("data-spoken", /./);
  await expect(trigger).toBeFocused();
});

test("skim mode persists across reloads", async ({page}) => {
  await page.goto("./");
  await page.getByRole("button", {name: "Skim mode (30s)"}).click();
  await page.reload();
  await expect(page.locator("#skim-summary")).toBeVisible();
  await expect(page.locator("#experience")).toBeHidden();
  await expect(page.locator(".metrics")).toBeVisible();
  await page.getByRole("button", {name: "Skim mode (30s)"}).click();
  await expect(page.locator("#experience")).toBeVisible();
});

test("role fit reorders and restores existing content", async ({page}) => {
  await page.goto("./");
  const skill = page.locator(".skill-grid dt").first();
  await expect(skill).toHaveText("Test automation");
  const ai = page.getByRole("button", {name: "AI-assisted QA", exact: true});
  await ai.click();
  await expect(skill).toHaveText("AI development and video QA");
  await expect(page.locator("#projects > section").first()).toHaveAttribute("id", "agentic");
  await expect(page.locator(".job").first().locator("li").first()).toContainText("acceptance criteria");
  await ai.click();
  await expect(skill).toHaveText("Test automation");
});

test("command palette finds a fuzzy command and opens it from the keyboard", async ({page}) => {
  await page.goto("./");
  await page.keyboard.press("Control+k");
  const input = page.getByRole("searchbox", {name: "Search commands"});
  await expect(input).toBeFocused();
  await input.fill("expr");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("button", {name: "Experience", exact: true})).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#experience$/);
  await page.keyboard.press("Control+k");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("twin answers suggested and typed questions", async ({page}) => {
  await page.goto("./");
  await page.getByRole("button", {name: "Biggest win?"}).click();
  await expect(page.locator("#twin-answer")).toContainText("under 30 minutes");
  await page.getByRole("button", {name: "Why Playwright?"}).click();
  await expect(page.locator("#twin-answer")).toContainText("40% faster");
  await page.getByRole("textbox", {name: "Your question"}).fill("What about HIPAA?");
  await page.getByRole("button", {name: "Ask", exact: true}).click();
  await expect(page.locator("#twin-answer")).toContainText("audit trails");
});

test("mobile layout and both themes pass axe", async ({page}) => {
  await page.setViewportSize({width: 360, height: 800});
  await page.goto("./");
  const theme = page.getByRole("button", {name: "Light theme"});
  await expect(page.locator(".narration button")).toHaveCount(7);
  for (const mode of ["light", "dark"]) {
    if (await theme.getAttribute("aria-pressed") !== String(mode === "light")) await theme.click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    const report = await new AxeBuilder({page}).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(report.violations.map(({id, nodes}) => ({id, nodes: nodes.map(node => node.target)}))).toEqual([]);
  }
});

test("live assets and both QA demos work on mobile without browser errors", async ({page, request}) => {
  await page.setViewportSize({width: 360, height: 800});
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("./");
  const portrait = page.getByRole("img", {name: "Portrait of Ramesh Aravind"});
  await expect.poll(() => portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await page.locator("#scenario").selectOption("timing");
  await expect(page.locator("#demo-status")).toHaveText("2 of 4 sample checks need review.");
  for (const [scenario, verdict] of [["contract", "Hold"], ["ui", "Ship"], ["flaky", "Hold"]]) {
    await page.locator("#agent-scenario").selectOption(scenario);
    await page.locator("#agent-run").click();
    await expect(page.locator("#release-verdict")).toHaveText(`Verdict: ${verdict}`);
    await expect(page.locator("#release-evidence li")).toHaveCount(3);
  }
  const pdfLink = await page.getByRole("link", {name: "Download résumé (PDF)"}).first().getAttribute("href");
  const pdf = await request.get(new URL(pdfLink!, page.url()).href);
  expect(pdf.ok()).toBe(true);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  expect(errors).toEqual([]);
});

test("light is the default even on a dark system and a manual choice persists", async ({page}) => {
  await page.emulateMedia({colorScheme: "dark"});
  await page.goto("./");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", {name: "Light theme"}).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("the static server keeps Sarvam credentials private", async ({request}) => {
  const response = await request.get("./.env");
  expect(response.status()).toBe(404);
});

test("portrait plays the published cloned voice and hides the transcript", async ({page, request}) => {
  const manifest = await (await request.get("./assets/media.json")).json();
  test.skip(!manifest.avatarAudio, "Cloned avatar audio has not been generated");
  await page.goto("./");
  const audioResponse = page.waitForResponse(response => response.url().endsWith("/assets/audio/avatar.mp3"));
  await page.getByRole("button", {name: /Meet Ramesh/}).click();
  expect((await audioResponse).ok()).toBe(true);
  const dialog = page.getByRole("dialog", {name: "Meet Ramesh"});
  await expect(dialog.getByText("Speaking · Ramesh’s cloned voice")).toBeVisible();
  await expect(dialog.locator("#avatar-transcript")).toBeHidden();
  await dialog.getByRole("button", {name: "Stop speaking"}).click();
  await expect(dialog.getByRole("button", {name: "Hear introduction again"})).toBeVisible();
});
