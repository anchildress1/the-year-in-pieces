import { json } from "@sveltejs/kit";
import { decodeCase } from "../../../lib/case";
import { judgment, record, explain } from "../../../lib/server/verdict";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async ({ request }) => {
  const game = decodeCase(await request.text());
  if (!game?.closing)
    return json(
      { error: "Cite a filed exhibit and select a reason." },
      { status: 400 },
    );
  return json(
    {
      outcome: judgment(game.closing),
      inference: explain(game.closing),
      record,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
};
