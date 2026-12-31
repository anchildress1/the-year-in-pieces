import { test, expect } from "@playwright/test";

const call = {
  witness: "Claude",
  question: "What changed in the rule?",
  history: [],
};

test("unconfigured witness endpoints return offline and reject invalid interviews", async ({
  request,
}) => {
  for (const witness of ["Claude", "Codex"]) {
    const response = await request.post("/api/witness", {
      data: { ...call, witness },
    });
    expect(response.status()).toBe(503);
  }
  const invalid = await request.post("/api/witness", {
    data: { ...call, witness: "Gemini" },
  });
  expect(invalid.status()).toBe(400);
});

test("offline lines never spend the live budget", async ({ request }) => {
  for (let ask = 0; ask < 51; ask++) {
    const response = await request.post("/api/witness", { data: call });
    expect(response.status()).toBe(503);
  }
});

test("the production server grades verdicts and blocks cross-site forms", async ({
  request,
  baseURL,
}) => {
  const data = JSON.stringify({
    entries: [{ id: "copy", place: "proof" }],
    closing: { verdict: "accuse", reason: "insurance", exhibit: "copy" },
  });
  const valid = await request.post("/api/verdict", {
    data,
    headers: { origin: baseURL!, "content-type": "application/json" },
  });
  expect(valid.status()).toBe(200);
  expect(await valid.json()).toMatchObject({ outcome: "Solved" });
  const crossSite = await request.post("/api/verdict", {
    data,
    headers: { origin: "https://example.com", "content-type": "text/plain" },
  });
  expect(crossSite.status()).toBe(403);
});
