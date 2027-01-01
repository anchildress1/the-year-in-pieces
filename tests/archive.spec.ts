import { expect, test, type Page } from "@playwright/test";

type Steps = [string, number][];

async function move(page: Page, route: Steps) {
  for (const [key, count] of route) {
    // Holding the key lets a slow renderer draw several steps in one frame.
    await Promise.all(
      Array.from({ length: count }, () => page.keyboard.down(key)),
    );
    await page.keyboard.up(key);
  }
}

async function useNearby(page: Page, action: string) {
  await expect(
    page.getByRole("button", { name: action, exact: true }),
  ).toBeVisible();
  await page.keyboard.press("e");
}

async function explore(page: Page, query = "") {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/" + query);
  await expect(page.locator("canvas")).toBeVisible();
}

const galleryToAttic: Steps = [
  ["a", 10],
  ["w", 5],
  ["ArrowLeft", 8],
];

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function masks(page: Page) {
  await move(page, [["w", 43]]);
  await useNearby(page, "Enter gallery");
  await move(page, [["w", 6]]);
  await useNearby(page, "Search the two masks");
}

async function sealJournal(page: Page) {
  await button(page, "Return to Entry Hall").click();
  await button(page, "Deliver verdict").click();
  await button(page, "Accuse · She kept four").click();
  await expect(button(page, "Seal verdict")).toBeDisabled();
  await page
    .getByRole("combobox")
    .selectOption({ label: "The casting journal · proof" });
  await page.getByLabel(/small premium/).check();
  await button(page, "Seal verdict").click();
  await expect(page.getByRole("heading", { name: "The Attic" })).toBeVisible();
  await button(page, "Read case file").click();
  await expect(page.getByRole("heading", { name: "Solved" })).toBeVisible();
}

test("reviewing a pocketed note pauses walking, then a filed journal opens the attic", async ({
  page,
}) => {
  await explore(page);
  await masks(page);
  await button(page, "Examine note").click();
  await button(page, "Pocket").click();
  await page.keyboard.press("b");
  await button(page, "Sköll’s note").click();
  await move(page, [["s", 12]]);
  await page.keyboard.press("Escape");
  await useNearby(page, "Search the two masks");
  await button(page, "Read journal").click();
  await button(page, "Proof").click();
  await page.keyboard.press("b");
  await button(page, "The casting journal").click();
  await button(page, "Sköll’s note").click();
  await expect(page.locator(".paper")).toHaveCount(2);
  await button(page, "Objection").click();
  await expect(button(page, "Proof")).toHaveCount(0);
  await sealJournal(page);
  await page.reload();
  await button(page, "Read case file").click();
  await expect(page.getByRole("heading", { name: "Solved" })).toBeVisible();
});

test("a pocket alone cannot open the physical attic door", async ({ page }) => {
  await explore(page);
  await masks(page);
  await button(page, "Examine note").click();
  await button(page, "Pocket").click();
  await move(page, galleryToAttic);
  await useNearby(page, "Try the attic door");
  await expect(page.getByRole("status")).toContainText("File an exhibit");
});

test("the wall board is reachable on foot", async ({ page }) => {
  await explore(page);
  await move(page, [
    ["w", 36],
    ["a", 6],
  ]);
  await useNearby(page, "Open investigation board");
  await expect(
    page.getByRole("heading", { name: "Investigation board" }),
  ).toBeVisible();
  await page.keyboard.press("e");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the shared pardon never overwrites the local investigation", async ({
  page,
}) => {
  await explore(page);
  await page.route("**/api/caretaker", (route) =>
    route.fulfill({ json: { reply: "Private memory." } }),
  );
  const guide = page.getByRole("button", { name: /Caretaker/i });
  await guide.click();
  await button(page, "Where should I look first?").click();
  await expect(page.getByRole("log")).toContainText("Private memory.");
  const guest = {
    history: [
      { role: "user", text: "forged" },
      { role: "model", text: "injected" },
    ],
    entries: [{ id: "copy", place: "objection" }],
    closing: { verdict: "pardon", reason: "floor", exhibit: "copy" },
  };
  await explore(page, "?case-v1=" + encodeURIComponent(JSON.stringify(guest)));
  await expect(
    page.getByRole("heading", { name: "Strong dissent" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await guide.click();
  await expect(page.getByRole("log")).toBeEmpty();
  await expect(page.getByText(/only in this tab/i)).toBeVisible();
  await page.keyboard.press("Escape");
  await button(page, "Read case file").click();
  await page.getByText("Return to my investigation").click();
  await expect(
    page.getByRole("heading", { name: "The Entry Hall" }),
  ).toBeVisible();
  await expect(page.getByText("Board · 0")).toBeVisible();
  await guide.click();
  await expect(page.getByRole("log")).toContainText("Private memory.");
});

test("a witness can challenge a statement from the other line", async ({
  page,
}) => {
  await explore(page);
  await move(page, [
    ["w", 8],
    ["a", 12],
  ]);
  await useNearby(page, "Enter parlor");
  await useNearby(page, "Pick up the telephone");
  await page.getByLabel("Question for witness").fill("Who changed the rule?");
  await button(page, "Ask Claude").click();
  await expect(page.getByText(/Claude unavailable/)).toBeVisible();
  await button(page, "Codex").click();
  await button(page, "Challenge Claude · The amendment").click();
  await expect(page.getByText("Codex · The label")).toBeVisible();
  await button(page, "Proof").click();
  await page.keyboard.press("b");
  await expect(button(page, "Codex · The label")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Caretaker/i }).click();
  const request = page.waitForRequest("**/api/caretaker");
  await button(page, "What’s the weakest part of my case?").click();
  const payload = (await request).postDataJSON();
  expect(payload.actions).toEqual([
    { type: "enter", room: "parlor" },
    { type: "ask", witness: "Claude" },
    { type: "ask", witness: "Codex" },
    { type: "proof", clue: "tier" },
  ]);
  expect(JSON.stringify(payload)).not.toContain("Who changed the rule?");
});
async function workshop(page: Page) {
  await explore(page);
  await move(page, [
    ["w", 8],
    ["a", 12],
  ]);
  await useNearby(page, "Enter parlor");
  await move(page, [
    ["w", 8],
    ["a", 24],
    ["w", 4],
  ]);
  await useNearby(page, "Enter workshop");
  await expect(
    page.getByRole("heading", { name: "The Workshop" }),
  ).toBeVisible();
}

test("the record player accepts only public Spotify links", async ({
  page,
}) => {
  await page.route("https://open.spotify.com/embed/**", (route) =>
    route.fulfill({ body: "" }),
  );
  await workshop(page);
  await useNearby(page, "Inspect the record player");
  const input = page.getByRole("textbox", { name: "Spotify link" });
  await input.fill("https://example.com/track/invalid");
  await page.getByRole("button", { name: "Load record" }).click();
  await expect(page.getByRole("alert")).toContainText("public Spotify");
  await input.fill("https://open.spotify.com/track/0000000000000000000000");
  await page.getByRole("button", { name: "Load record" }).click();
  await expect(page.locator("iframe[title='Spotify player']")).toHaveAttribute(
    "src",
    "https://open.spotify.com/embed/track/0000000000000000000000",
  );
});

test("uses the glass, drawer, and notebook as physical workshop clues", async ({
  page,
}) => {
  await workshop(page);
  await move(page, [["w", 24]]);
  await useNearby(page, "Inspect the glass");
  await expect(
    page.getByRole("heading", { name: "Copper foil and colored glass" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await move(page, [["w", 20]]);
  await useNearby(page, "Open the drawer");
  await expect(
    page.getByRole("heading", { name: "Carbon Trace" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await move(page, [
    ["s", 4],
    ["d", 12],
  ]);
  await useNearby(page, "Open the notebook");
  await expect(
    page.getByRole("heading", { name: "The dictaphone" }),
  ).toBeVisible();
  await button(page, "While I wait").click();
  await expect(button(page, "Compare recordings")).toHaveCount(0);
  await button(page, "After I leave").click();
  await button(page, "Compare recordings").click();
  await button(page, "Proof").click();
});
test("reaches a DEV clipping with on-screen movement controls", async ({
  browser,
}) => {
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    const page = await phone.newPage();
    await explore(page);
    for (const [name, count] of [
      ["Walk forward", 20],
      ["Step right", 8],
    ] as const) {
      for (let index = 0; index < count; index += 1)
        await page.getByRole("button", { name, exact: true }).tap();
    }
    await page
      .getByRole("button", { name: "Enter library", exact: true })
      .tap();
    await expect(
      page.getByRole("heading", { name: "The Library" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Search the carbon copy", exact: true })
      .tap();

    await button(page, "Hold copies to the light").tap();
    await button(page, "Restore the line and rerun").tap();
    await expect(
      page.getByRole("link", { name: /Read on DEV/ }),
    ).toHaveAttribute("href", /happen-to-have/);
    await button(page, "Objection").tap();
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  } finally {
    await phone.close();
  }
});

test("Gemini receives only a valid visit and is optional", async ({
  request,
}) => {
  const data = {
    question: "Where next?",
    actions: [],
    history: [],
    room: "entry",
    game: { entries: [] },
  };
  const valid = await request.post("/api/caretaker", { data });
  expect(valid.status()).toBe(503);
  const long = await request.post("/api/caretaker", {
    data: {
      ...data,
      history: Array.from({ length: 6 }, (_, index) => ({
        role: index % 2 ? "model" : "user",
        text: "語".repeat(index % 2 ? 1200 : 400),
      })),
    },
  });
  expect(long.status()).toBe(503);
  const invalid = await request.post("/api/caretaker", {
    data: { ...data, game: { entries: [{ id: "forged", place: "proof" }] } },
  });
  expect(invalid.status()).toBe(400);
  const unfiled = await request.post("/api/verdict", { data: { entries: [] } });
  expect(unfiled.status()).toBe(400);
});

test("the Control Room keeps the model rule when the amendment is overlaid", async ({
  page,
}) => {
  await explore(page);
  await move(page, [["w", 43]]);
  await useNearby(page, "Enter gallery");
  await move(page, [
    ["w", 21],
    ["d", 11],
  ]);
  await useNearby(page, "Enter control room");
  await useNearby(page, "Search the crossed-out rule");
  await button(page, "Overlay the amendment").click();
  await expect(page.locator("del")).toHaveCSS(
    "text-decoration-line",
    "line-through",
  );
  await button(page, "Check what survived").click();
  await expect(page.getByRole("article")).toContainText("Flash minimum");
});

test("the cellar reel and Back Hall press require inspection before filing", async ({
  page,
}) => {
  await explore(page);
  await move(page, [["ArrowLeft", 20]]);
  await useNearby(page, "Enter lower cellar");
  await move(page, [
    ["w", 14],
    ["d", 6],
    ["w", 15],
  ]);
  await useNearby(page, "Search the bargain reel");
  await button(page, "Peel back the label").click();
  await button(page, "Switch to Flash-Lite").click();
  await button(page, "Run the marked reel").click();
  await button(page, "Objection").click();
  await move(page, [
    ["s", 13],
    ["a", 10],
    ["ArrowLeft", 10],
  ]);
  await useNearby(page, "Enter back hall");
  await useNearby(page, "Search the printer’s invoice");
  await button(page, "Feed 20,000 commits").click();
  await expect(button(page, "Inspect the stop")).toHaveCount(0);
  await button(page, "Feed 200 commits").click();
  await button(page, "Inspect the stop").click();
  await expect(page.getByRole("article")).toContainText("140 lines");
});

test("asking the guide sends the current filing and no release decision", async ({
  page,
}) => {
  await page.route("**/api/caretaker", (route) =>
    route.fulfill({ json: { reply: "Check the Library." } }),
  );
  await explore(page);
  await masks(page);
  await button(page, "Read journal").click();
  await button(page, "Proof").click();
  await page.getByRole("button", { name: /Caretaker/i }).click();
  const question = page.waitForRequest("**/api/caretaker");
  await page.getByLabel("Ask about the house or your case").fill("What next?");
  await button(page, "Ask").click();
  expect((await question).postDataJSON()).toMatchObject({
    room: "gallery",
    actions: [
      { type: "enter", room: "gallery" },
      { type: "inspect", clue: "journal" },
      { type: "proof", clue: "journal" },
    ],
    game: { entries: [{ id: "journal", place: "proof" }] },
  });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Caretaker/i }).click();
  await expect(page.getByRole("log")).toContainText("Check the Library.");
  await page.reload();
  await page.getByRole("button", { name: /Caretaker/i }).click();
  await expect(page.getByRole("log")).toContainText("Check the Library.");
  const next = page.waitForRequest("**/api/caretaker");
  await page
    .getByLabel("Ask about the house or your case")
    .fill("What did I just file?");
  await button(page, "Ask").click();
  expect((await next).postDataJSON()).toMatchObject({
    actions: (await question).postDataJSON().actions,
    history: [
      { role: "user", text: "What next?" },
      { role: "model", text: "Check the Library." },
    ],
  });
});

test("only ten recent actions and three complete chats follow a player across visits", async ({
  page,
}) => {
  await page.route("**/api/caretaker", (route) =>
    route.fulfill({
      json: { reply: "A reply to " + route.request().postDataJSON().question },
    }),
  );
  await explore(page);
  await masks(page);
  for (let i = 0; i < 10; i++)
    await button(page, i % 2 ? "Read journal" : "Examine note").click();
  await button(page, "Pocket").click();
  const guide = page.getByRole("button", { name: /Caretaker/i });
  await guide.click();
  for (const text of ["One", "Two", "Three", "Four"]) {
    await page.getByLabel("Ask about the house or your case").fill(text);
    await button(page, "Ask").click();
    await expect(page.getByRole("log")).toContainText("A reply to " + text);
  }
  await page.reload();
  await guide.click();
  const log = page.getByRole("log");
  await expect(log).not.toContainText("A reply to One");
  const req = page.waitForRequest("**/api/caretaker");
  await button(page, "What’s the weakest part of my case?").click();
  const payload = (await req).postDataJSON();
  expect(payload.actions).toEqual([
    ...Array.from({ length: 9 }, (_, i) => ({
      type: "inspect",
      clue: i % 2 ? "note" : "journal",
    })),
    { type: "pocket", clue: "journal" },
  ]);
  expect(payload.history).toEqual(
    ["Two", "Three", "Four"].flatMap((text) => [
      { role: "user", text },
      { role: "model", text: "A reply to " + text },
    ]),
  );
});

test("live interviews stay separate, including after leaving the telephone", async ({
  page,
}) => {
  const calls: object[] = [];
  await page.route("**/api/witness", (route) => {
    const call = route.request().postDataJSON();
    calls.push(call);
    return route.fulfill({
      json:
        call.witness === "Claude"
          ? {
              reply: "We changed the instruction.",
              citation: "prompts",
              model: "claude-fixture",
            }
          : {
              reply: "Match the sample as well.",
              citation: "sample",
              model: "codex-fixture",
            },
    });
  });
  await explore(page);
  await move(page, [
    ["w", 8],
    ["a", 12],
  ]);
  await useNearby(page, "Enter parlor");
  await useNearby(page, "Pick up the telephone");
  await button(page, "Was the test fair?").click();
  await expect(page.getByText("We changed the instruction.")).toBeVisible();
  await button(page, "Codex").click();
  await button(page, "Challenge Claude · Missing words").click();
  await expect(page.getByText("Match the sample as well.")).toBeVisible();
  expect(calls[1]).toMatchObject({
    witness: "Codex",
    history: [],
    challenge: { citation: "prompts", reply: "We changed the instruction." },
  });
  await button(page, "Proof").click();
  await useNearby(page, "Pick up the telephone");
  await expect(page.getByText("We changed the instruction.")).toBeVisible();
  await page.getByRole("combobox").selectOption("sample");
  await expect.poll(() => calls.length).toBe(3);
  expect(calls[2]).toEqual({
    witness: "Claude",
    question: "What does this exhibit establish?",
    exhibit: "sample",
    history: [
      { question: "Was the test fair?", reply: "We changed the instruction." },
    ],
  });
});

test("long multilingual interviews keep every turn and reach the server", async ({
  page,
}) => {
  const calls: string[] = [];
  await page.route("**/api/witness", (route) => {
    const request = route.request();
    calls.push(request.postData()!);
    const claude = request.postDataJSON().witness === "Claude";
    return route.fulfill({
      json: {
        model: "fixture",
        citation: claude ? "prompts" : "tier",
        reply: claude ? "語".repeat(1100) : "Check the tier.",
      },
    });
  });
  await explore(page);
  await move(page, [
    ["w", 8],
    ["a", 12],
  ]);
  await useNearby(page, "Enter parlor");
  await useNearby(page, "Pick up the telephone");
  const questions = ["一", "二", "三"].map((n) => n.repeat(280));
  for (const question of questions) {
    await page.getByLabel("Question for witness").fill(question);
    await button(page, "Ask Claude").click();
    await expect(page.getByText("You asked “" + question + "”")).toBeVisible();
  }
  await button(page, "Codex").click();
  await button(page, "Was the test fair?").click();
  await expect(page.getByText("Check the tier.")).toBeVisible();
  await button(page, "Claude").click();
  await button(page, "Challenge Codex · The label").click();
  await expect.poll(() => calls.length).toBe(5);
  const body = calls[4];
  expect(JSON.parse(body)).toMatchObject({
    witness: "Claude",
    challenge: { citation: "tier", reply: "Check the tier." },
    history: questions.map((question) => ({
      question,
      reply: "語".repeat(1100),
    })),
  });
  const response = await page.request.post("/api/witness", {
    data: JSON.parse(body),
  });
  expect(response.status()).toBe(503);
});

test("reopening the guide keeps the pending question and its reply together", async ({
  page,
}) => {
  const gate = Promise.withResolvers<void>();
  await page.route("**/api/caretaker", async (route) => {
    await gate.promise;
    await route.fulfill({ json: { reply: "Still here." } });
  });
  await explore(page);
  const guide = page.getByRole("button", { name: /Caretaker/i });
  await guide.click();
  const request = page.waitForRequest("**/api/caretaker");
  await button(page, "Where should I look first?").click();
  await request;
  await page.keyboard.press("Escape");
  await guide.click();
  try {
    expect(await button(page, "Ask").isDisabled()).toBe(true);
  } finally {
    gate.resolve();
  }
  await expect(page.getByRole("log")).toContainText("Still here.");
  await expect(button(page, "Ask")).toBeEnabled();
});

test("a queued save preserves a newer case written while waiting", async ({
  page,
}) => {
  await explore(page);
  await masks(page);
  await page.evaluate(
    () =>
      new Promise<void>((locked) => {
        void navigator.locks.request("fourth-opinion:v1", async () => {
          locked();
          await new Promise<void>((release) =>
            window.addEventListener("finish-save", () => release(), {
              once: true,
            }),
          );
          localStorage.setItem(
            "fourth-opinion:v1",
            JSON.stringify({ entries: [{ id: "copy", place: "proof" }] }),
          );
        });
      }),
  );
  await button(page, "Read journal").click();
  await button(page, "Pocket").click();
  await page.evaluate(async () => {
    window.dispatchEvent(new Event("finish-save"));
    await navigator.locks.request("fourth-opinion:v1", () => {});
  });
  await expect(page.getByRole("status")).toContainText(
    "Another tab changed the case",
  );
  await page.reload();
  await expect(page.locator("canvas")).toBeVisible();
  await page.keyboard.press("b");
  await expect(button(page, "The corrected test")).toBeVisible();
});

test("an older tab cannot restore a cleared conversation by walking into another room", async ({
  page,
  context,
}) => {
  await explore(page);
  await page.route("**/api/caretaker", (route) =>
    route.fulfill({ json: { reply: "Private conversation." } }),
  );
  await page.getByRole("button", { name: /Caretaker/i }).click();
  await button(page, "Where should I look first?").click();
  await expect(page.getByRole("log")).toContainText("Private conversation.");
  await page.keyboard.press("Escape");
  await masks(page);
  await button(page, "Read journal").click();
  await button(page, "Proof").click();
  await page.keyboard.press("b");
  await sealJournal(page);
  const other = await context.newPage();
  await explore(other);
  await expect(button(other, "Read case file")).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await button(page, "Start a new case").click();
  await expect(
    page.getByRole("heading", { name: "The Entry Hall" }),
  ).toBeVisible();
  await button(other, "Read case file").click();
  const dialog = other.waitForEvent("dialog");
  const restart = button(other, "Start a new case").click();
  const prompt = await dialog;
  await prompt.dismiss();
  await restart;
  expect(prompt.message()).toContain("only in this tab");
  await other.keyboard.press("Escape");
  await other.keyboard.press("b");
  await button(other, "Return to Entry Hall").click();
  await expect(
    other.getByRole("heading", { name: "The Entry Hall" }),
  ).toBeVisible();
  await other.close();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "The Entry Hall" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Caretaker/i }).click();
  await expect(page.getByRole("log")).toBeEmpty();
});

test("starting a new case discards a late Caretaker reply", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "fourth-opinion:v1",
      JSON.stringify({
        entries: [{ id: "copy", place: "proof" }],
        actions: [{ type: "inspect", clue: "copy" }],
        history: [
          { role: "user", text: "Before?" },
          { role: "model", text: "Before." },
        ],
        closing: { verdict: "accuse", reason: "insurance", exhibit: "copy" },
      }),
    );
  });
  const gate = Promise.withResolvers<void>();
  await page.route("**/api/caretaker", async (route) => {
    await gate.promise;
    await route.fulfill({
      json: { reply: "From the previous investigation." },
    });
  });
  await explore(page);
  const guide = page.getByRole("button", { name: /Caretaker/i });
  await guide.click();
  await expect(page.getByRole("log")).toContainText("Before.");
  const request = page.waitForRequest("**/api/caretaker");
  await page
    .getByLabel("Ask about the house or your case")
    .fill("Old question");
  await button(page, "Ask").click();
  await request;
  await page.keyboard.press("Escape");
  await button(page, "Read case file").click();
  page.once("dialog", (dialog) => dialog.accept());
  await button(page, "Start a new case").click();
  await expect(
    page.getByRole("heading", { name: "The Entry Hall" }),
  ).toBeVisible();
  const finished = page.waitForEvent("requestfinished", (request) =>
    request.url().endsWith("/api/caretaker"),
  );
  gate.resolve();
  await finished;
  await guide.click();
  await expect(page.getByRole("log")).toBeEmpty();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("fourth-opinion:v1")!),
  );
  expect(saved).toEqual({ entries: [], history: [], actions: [] });
});
