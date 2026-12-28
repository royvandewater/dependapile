import { createServer, type Server } from "node:http";
import { groupAlerts, type Alert } from "./group.ts";
import { renderReport } from "./render.ts";

export const createReportServer = (
  account: string,
  fetchAlerts: (account: string) => Promise<Alert[]>,
): Server =>
  createServer(async (request, response) => {
    if (request.url !== "/") {
      response.writeHead(404);
      response.end();
      return;
    }
    const html = renderReport(account, groupAlerts(await fetchAlerts(account)));
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(html);
  });
