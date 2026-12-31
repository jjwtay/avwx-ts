/** Asks AWC for a document. */
import { setTimeout as sleep } from "node:timers/promises";

const TIMEOUT_MS = 30_000;
const WAIT_MS = 5000;

/** What AWC answers, and whether it is worth asking again when that is not a document. */
async function ask(
  url: string,
): Promise<{ readonly body: Buffer } | { readonly problem: string; readonly isOfServer: boolean }> {
  try {
    const response = await fetch(url, {
      headers: { "user-agent": "avwx-ts-check" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok
      ? { body: Buffer.from(await response.arrayBuffer()) }
      : { problem: `HTTP ${response.status}`, isOfServer: response.status >= 500 };
  } catch (error) {
    const { message, cause } = error instanceof Error ? error : new Error(String(error));
    const reason = cause instanceof Error ? `, ${cause.message}` : "";
    return { problem: `${message}${reason}`, isOfServer: true };
  }
}

/**
 * The body of what AWC answers for `url`. After a server error, or without a whole answer, it asks a
 * second time: on December 31, 2026, AWC answered `502` once and closed a connection once.
 *
 * @param waitMs - For how long to wait before the second time.
 * @throws When there is no body the second time either, or when the request is wrong.
 */
export async function bodyOf(url: string, waitMs: number = WAIT_MS): Promise<Buffer> {
  const first = await ask(url);
  if ("body" in first) {
    return first.body;
  }
  if (!first.isOfServer) {
    throw new Error(`${url}: ${first.problem}`);
  }
  console.log(`${url}: ${first.problem}, asking a second time`);
  await sleep(waitMs);
  const second = await ask(url);
  if ("body" in second) {
    return second.body;
  }
  throw new Error(`${url}: ${second.problem}`);
}
