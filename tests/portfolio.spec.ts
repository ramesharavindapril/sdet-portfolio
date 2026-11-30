import {expect, test} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("the roaming pet stays muted while scrolling with no pop-up or old narration controls", async ({page}) => {
  const mediaRequests: string[] = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname.endsWith(".mp3")) mediaRequests.push(request.url());
  });
  await page.goto("./");
  await expect(page.getByText("Catch me to unmute me")).toBeVisible();
  await expect(page.getByText(/Audio coming soon|Transcript|Explore with Ramesh/)).toHaveCount(0);
  await expect(page.locator("#guide-panel")).toHaveCount(0);
  await expect(page.getByRole("button", {name: "Unmute portfolio narration", exact: true})).toHaveAttribute("aria-pressed", "true");
  await page.locator("#work").evaluate(section => section.scrollIntoView({block: "start", behavior: "instant"}));
  await expect(page.locator("#work")).toBeInViewport();
  await expect(page.locator("#guide-status")).toBeEmpty();
  expect(mediaRequests).toEqual([]);
});

test("unmuting enables scroll narration and catching the pet again mutes it", async ({page}) => {
  await page.goto("./");
  await page.getByRole("button", {name: "Unmute portfolio narration", exact: true}).click();
  await expect(page.locator("#guide-status")).toHaveText("Speaking · Introduction");
  const response = page.waitForResponse(response => new URL(response.url()).pathname.endsWith("/assets/audio/skills.mp3"));
  await page.locator("#skills").evaluate(section => section.scrollIntoView({block: "start", behavior: "instant"}));
  expect((await response).ok()).toBe(true);
  await expect(page.locator("#guide-status")).toHaveText("Speaking · Skills");
  await page.getByRole("button", {name: "Mute portfolio narration", exact: true}).click();
  await expect(page.getByRole("button", {name: "Unmute portfolio narration", exact: true})).toHaveAttribute("aria-pressed", "true");
  await page.locator("#work").evaluate(section => section.scrollIntoView({block: "start", behavior: "instant"}));
  await expect(page.locator("#guide-status")).toHaveText("Narration muted.");
  await page.getByRole("button", {name: "Unmute portfolio narration", exact: true}).click();
  await expect(page.locator("#guide-status")).toHaveText("Speaking · StreamGuard");
});

test("blocked scroll audio retries after the visitor clicks elsewhere", async ({page}) => {
  await page.addInitScript(() => {
    let allowed = false;
    document.addEventListener("click", event => { if (!(event.target as Element).closest("#guide-avatar")) allowed = true; }, {capture: true});
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!allowed) return Promise.reject(new DOMException("Gesture required", "NotAllowedError"));
      return play.call(this);
    };
  });
  await page.goto("./");
  await page.locator("#work").evaluate(section => section.scrollIntoView({block: "start", behavior: "instant"}));
  await page.getByRole("button", {name: "Unmute portfolio narration", exact: true}).click();
  await expect(page.locator("#guide-status")).toHaveText("Interact with the page to allow narration.");
  await page.locator("#work-title").click();
  await expect(page.locator("#guide-status")).toHaveText("Speaking · StreamGuard");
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
  await expect(page.locator(".skill-grid .fit-match").filter({hasText: "CI/CD and DevOps"})).toBeVisible();
  await expect(page.locator(".skill-grid .fit-match").filter({hasText: "AI development and video QA"})).toBeVisible();
  await expect(page.locator("#projects > section").first()).toHaveAttribute("id", "agentic");
  await expect(page.locator(".job").first().locator("li").first()).toContainText("acceptance criteria");
  await ai.click();
  await expect(skill).toHaveText("Test automation");
  await page.getByRole("button", {name: "CI/CD quality gates", exact: true}).click();
  await expect(page.locator(".skill-grid .fit-match").filter({hasText: "CI/CD and DevOps"})).toBeVisible();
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
  await expect(page.getByRole("button", {name: "Unmute portfolio narration", exact: true})).toBeVisible();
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
  const download = page.getByRole("link", {name: "Download résumé (PDF)"});
  await expect(download).toHaveCount(1);
  const pdfLink = await download.getAttribute("href");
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

test("all seven deployed narration files are available", async ({request}) => {
  const narration = await (await request.get("./assets/narration.json")).json();
  expect(narration).toHaveLength(7);
  for (const section of narration) {
    const response = await request.head(`./${section.audio}`);
    expect(response.ok(), section.id).toBe(true);
    expect(response.headers()["content-type"]).toMatch(/^audio\//);
  }
});

test("the pet roams horizontally and stumbles only with motion enabled", async ({page}) => {
  await page.goto("./");
  const lane = page.locator(".guide-lane");
  const pet = page.locator("#guide-avatar");
  const scroll = () => page.locator("#skills").evaluate(section => section.scrollIntoView({block: "start", behavior: "instant"}));
  await expect(lane).toHaveCSS("animation-name", "none");
  await scroll();
  await expect(pet).not.toHaveClass(/guide-stumbling/);
  await page.emulateMedia({reducedMotion: "no-preference"});
  await expect(lane).toHaveCSS("animation-name", /pet-roam/);
  await page.locator("#contact").evaluate(section => section.scrollIntoView({block: "start", behavior: "instant"}));
  await expect(pet).toHaveClass(/guide-stumbling/);
  await expect(pet).not.toHaveClass(/guide-stumbling/);
});

test("StreamGuard and the skills list reflect the deployment stack", async ({page}) => {
  await page.goto("./");
  const work = page.locator("#work .case-layout");
  for (const tool of ["Temporal", "Docker", "Kubernetes", "AWS EKS"]) {
    await expect(work).toContainText(tool);
  }
  const devops = page.locator("#skills .skill-grid > div").filter({hasText: "CI/CD and DevOps"});
  await expect(devops.locator("dd")).toHaveText("GitHub Actions, Jenkins, Docker, Kubernetes (AWS EKS), Temporal, Maven, Git");

  await page.getByRole("textbox", {name: "Your question"}).fill("What is your Docker / Kubernetes / Temporal experience?");
  await page.getByRole("button", {name: "Ask", exact: true}).click();
  await expect(page.locator("#twin-answer")).toHaveText(
    "StreamGuard runs as Docker images on Kubernetes (AWS EKS) with Temporal workflows."
  );
});

test("résumé download and command palette use the v3 PDF", async ({page, request}) => {
  const v3Path = "assets/Ramesh_Aravind_Senior_SDET_v3.pdf?v=portfolio-link";
  const pdf = await request.head(`./${v3Path}`);
  expect(pdf.ok()).toBe(true);
  const bytes = await (await request.get(`./${v3Path}`)).body();
  expect(bytes.includes(Buffer.from("https://ramesharavindapril.github.io/sdet-portfolio/"))).toBe(true);
  await page.goto("./");
  await expect(page.getByRole("link", {name: "Download résumé (PDF)"})).toHaveAttribute("href", v3Path);
  await page.evaluate(() => {
    window.open = (url?: string | URL) => {
      document.documentElement.dataset.openedResume = String(url);
      return null;
    };
  });
  await page.getByRole("button", {name: "Commands", exact: true}).click();
  await page.getByRole("button", {name: "Open résumé PDF", exact: true}).click();
  await expect(page.locator("html")).toHaveAttribute("data-opened-resume", v3Path);
});

test("the portrait returns on pause and end, and the video resumes after pause", async ({page}) => {
  const isIntro = (url: string) => new URL(url).pathname.endsWith("/assets/video/ramesh-introduction.mp4");
  const videoRequests: string[] = [];
  page.on("request", request => { if (isIntro(request.url())) videoRequests.push(request.url()); });
  await page.goto("./");
  const poster = page.getByRole("link", {name: "Play Ramesh’s introduction"});
  const video = page.locator("#intro-video");
  await expect(poster).toBeVisible();
  await expect(video).toBeHidden();
  expect(videoRequests).toEqual([]);

  const response = page.waitForResponse(response => isIntro(response.url()));
  await poster.press("Enter");
  expect((await response).ok()).toBe(true);
  await expect(poster).toBeHidden();
  await expect(video).toBeVisible();
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) =>
    !element.paused && !element.muted && element.currentTime > 0
  )).toBe(true);

  const pausedAt = await video.evaluate((element: HTMLVideoElement) => {
    element.pause();
    return element.currentTime;
  });
  await expect(poster).toBeVisible();
  await expect(video).toBeHidden();
  await poster.press("Enter");
  await expect(video).toBeVisible();
  await expect.poll(() => video.evaluate((element: HTMLVideoElement, previousTime) =>
    !element.paused && element.currentTime > previousTime, pausedAt
  )).toBe(true);

  await video.evaluate((element: HTMLVideoElement) => {
    element.playbackRate = 16;
  });
  await expect(poster).toBeVisible({timeout: 15_000});
  await expect(video).toBeHidden();
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBe(0);
});
