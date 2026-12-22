import { createServer, type IncomingHttpHeaders } from "node:http";

export type ReceivedRequest = { body: string; headers: IncomingHttpHeaders };

/** A local HTTP receiver. `statuses` answers the first requests, then 204. */
export async function startWebhookReceiver() {
  const requests: ReceivedRequest[] = [];
  const statuses: number[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      requests.push({ body, headers: req.headers });
      res.writeHead(statuses.shift() ?? 204);
      res.end();
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("No receiver address");
  }
  return {
    url: `http://127.0.0.1:${address.port}/kaneo`,
    requests,
    statuses,
    close: async () => {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}
