import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodyOf } from "../check-live/body-of.ts";

let server: Server;
let handlers: RequestListener[];
let asked: (string | undefined)[];
let url: string;

/** Answers with `status` and `body`. */
const answer =
  (status: number, body = ""): RequestListener =>
  (_request, response) =>
    response.writeHead(status).end(body);

/** Closes the connection without an answer. */
const hangUp: RequestListener = (request) => request.socket.destroy();

/** Closes the connection in the middle of the answer. */
const breakOff: RequestListener = (_request, response) => {
  response.writeHead(200, { "content-length": "100" });
  response.write("<resp", () => response.destroy());
};

beforeEach(async () => {
  asked = [];
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  server = createServer((request, response) => {
    asked.push(request.headers["user-agent"]);
    handlers.shift()?.(request, response);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/data`;
});

afterEach(() => {
  vi.restoreAllMocks();
  server.closeAllConnections();
  server.close();
});

describe("bodyOf", () => {
  it("gives the body, and says who asks without a name of a person", async () => {
    handlers = [answer(200, "<response/>")];
    expect((await bodyOf(url, 1)).toString()).toBe("<response/>");
    expect(asked).toEqual(["avwx-ts-check"]);
    expect(console.log).not.toHaveBeenCalled();
  });

  it.each([
    ["a server error", answer(502)],
    ["a connection that is closed", hangUp],
    ["an answer that breaks off", breakOff],
  ])("asks a second time after %s, and says so", async (_name, first) => {
    handlers = [first, answer(200, "<response/>")];
    expect((await bodyOf(url, 1)).toString()).toBe("<response/>");
    expect(asked).toHaveLength(2);
    expect(console.log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(url));
  });

  it("does not ask a third time", async () => {
    handlers = [answer(502), answer(503), answer(200)];
    await expect(bodyOf(url, 1)).rejects.toThrow(`${url}: HTTP 503`);
    expect(asked).toHaveLength(2);
  });

  it.each([400, 404, 429])("does not ask again after HTTP %i", async (status) => {
    handlers = [answer(status), answer(200)];
    await expect(bodyOf(url, 1)).rejects.toThrow(`${url}: HTTP ${status}`);
    expect(asked).toHaveLength(1);
  });
});
