const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { auditAgent, sampleAgents } = require("./src/trust-engine");

const port = Number(process.env.PORT || 4177);
const rootDir = __dirname;
let latestAudit = auditAgent(sampleAgents.trustLab);

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg"
};

function resolveRequestPath(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split("?")[0]);
  const requestedPath = cleanPath === "/" ? "/index.html" : cleanPath;
  const absolutePath = path.normalize(path.join(rootDir, requestedPath));

  // 防止通过 ../ 读取项目目录外的文件。
  if (!absolutePath.startsWith(rootDir)) {
    return null;
  }

  return absolutePath;
}

function readRequestBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk;

      // 原型服务只接收小型 agent listing，避免误传大文件拖垮 demo。
      if (body.length > 250000) {
        request.destroy();
        reject(new Error("Request body too large"));
      }
    });

    request.on("end", () => resolve(body));
    request.on("error", reject);
  });
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  response.end(JSON.stringify(payload, null, 2));
}

function sendText(response, statusCode, text, contentType) {
  response.writeHead(statusCode, {
    "Content-Type": contentType,
    "Access-Control-Allow-Origin": "*"
  });
  response.end(text);
}

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url || "/", `http://${request.headers.host || "127.0.0.1"}`);

  if (request.method === "OPTIONS") {
    sendJson(response, 204, {});
    return;
  }

  if (request.method === "POST" && requestUrl.pathname === "/call") {
    readRequestBody(request)
      .then((body) => {
        const payload = body ? JSON.parse(body) : {};
        latestAudit = auditAgent(payload.agent_listing_or_readme || payload.input || sampleAgents.trustLab, {
          priceTier: payload.price_tier || "buyer"
        });
        sendJson(response, 200, latestAudit);
      })
      .catch((error) => {
        sendJson(response, 400, {
          error: "Invalid trust audit request",
          detail: error.message
        });
      });
    return;
  }

  if (request.method === "GET" && requestUrl.pathname === "/reports/latest.md") {
    sendText(response, 200, latestAudit.markdownReport, "text/markdown; charset=utf-8");
    return;
  }

  if (request.method === "GET" && requestUrl.pathname === "/receipts/latest.json") {
    sendJson(response, 200, latestAudit.receipt);
    return;
  }

  const absolutePath = resolveRequestPath(request.url || "/");

  if (!absolutePath) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(absolutePath, (error, fileBuffer) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }

    const extension = path.extname(absolutePath).toLowerCase();
    response.writeHead(200, {
      "Content-Type": contentTypes[extension] || "application/octet-stream"
    });
    response.end(fileBuffer);
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`CROO Agent Trust Lab is running at http://127.0.0.1:${port}`);
  console.log(`Callable endpoint: POST http://127.0.0.1:${port}/call`);
});
