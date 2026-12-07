"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startServer = startServer;
const promises_1 = require("node:fs/promises");
const node_http_1 = require("node:http");
const node_path_1 = require("node:path");
const router_1 = require("./router");
/**
 * Content types for static files, by extension. Anything else is
 * served as octet-stream.
 */
const CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".txt": "text/plain; charset=utf-8",
};
/**
 * Collects a request's body as one UTF-8 string.
 *
 * @param request the incoming HTTP request.
 * @returns the whole body, or the empty string when there was none.
 */
function readBody(request) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        request.on("data", (chunk) => {
            chunks.push(chunk);
        });
        request.on("end", () => {
            resolve(Buffer.concat(chunks).toString("utf8"));
        });
        request.on("error", reject);
    });
}
/**
 * Parses a request body as JSON.
 *
 * @param text the raw body.
 * @returns ok with the parsed value (undefined for an empty body), or an error
 *   when the text is not valid JSON.
 */
function parseBody(text) {
    if (text === "") {
        return { ok: true, value: undefined };
    }
    try {
        return { ok: true, value: JSON.parse(text) };
    }
    catch {
        return { ok: false, error: "request body is not valid JSON" };
    }
}
/** The methods `dispatch` accepts. A request's method is matched against these. */
const METHODS = ["GET", "POST", "PUT", "DELETE"];
/**
 * Reads the file under `staticDir` that `path` names, refusing any path that
 * resolves outside the directory.
 *
 * @param staticDir the directory files are served from.
 * @param path the request path; a trailing "/" means its index.html.
 * @returns the file's bytes and content type, a 403 for a path outside the
 *   directory, or a 404 for a missing file.
 */
async function serveFile(staticDir, path) {
    const relative = path.endsWith("/") ? path + "index.html" : path;
    const root = (0, node_path_1.resolve)(staticDir);
    const file = (0, node_path_1.resolve)(root, "." + decodeURIComponent(relative));
    if (!file.startsWith(root + node_path_1.sep)) {
        return (0, router_1.fail)(403, "path is outside the static directory");
    }
    try {
        const content = await (0, promises_1.readFile)(file);
        return { status: 200, contentType: CONTENT_TYPES[(0, node_path_1.extname)(file)] ?? "application/octet-stream", content: content };
    }
    catch {
        return (0, router_1.fail)(404, "no route or file matches GET " + path);
    }
}
/**
 * Handles a single API request. Parses the body, dispatches to the matching
 * handler, and turns any unhandled exception into a 500.
 *
 * @param routes the route table.
 * @param service the application state handlers are given.
 * @param method the request method, already known to be one we route.
 * @param request the incoming HTTP request.
 * @returns the handler's response, a 400 for a body that is not JSON, or a
 *   500 for a handler that threw.
 */
async function handleApi(routes, service, method, request) {
    const body = parseBody(await readBody(request));
    if (!body.ok) {
        return (0, router_1.fail)(400, body.error);
    }
    try {
        return await (0, router_1.dispatch)(routes, service, method, request.url ?? "/", body.value);
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return (0, router_1.fail)(500, "handler threw: " + message);
    }
}
/**
 * Decides how one request is handled: a CORS preflight, a static file, an
 * API call, or a 405 for an unroutable method.
 *
 * @param routes the route table.
 * @param service the application state handlers are given.
 * @param options the server's CORS and static-directory settings.
 * @param request the incoming HTTP request.
 * @returns a JSON response, or a file response for static content.
 */
function handle(routes, service, options, request) {
    const name = request.method ?? "GET";
    const url = request.url ?? "/";
    if (name === "OPTIONS" && options.cors !== false) {
        return Promise.resolve({ status: 204, body: undefined });
    }
    const method = METHODS.find((known) => known === name);
    if (method === undefined) {
        return Promise.resolve((0, router_1.fail)(405, "unsupported method " + name));
    }
    if (method === "GET" && options.staticDir !== undefined && (0, router_1.findRoute)(routes, method, (0, router_1.pathOf)(url)) === undefined) {
        return serveFile(options.staticDir, (0, router_1.pathOf)(url));
    }
    return handleApi(routes, service, method, request);
}
/**
 * Writes a response to the network: either a file's bytes with its content
 * type, or the body serialised as JSON. Adds the CORS headers when asked.
 *
 * @param response the outgoing HTTP response.
 * @param result what to send.
 * @param cors whether to add the CORS headers.
 */
function send(response, result, cors) {
    if (cors) {
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }
    response.statusCode = result.status;
    if ("content" in result) {
        response.setHeader("Content-Type", result.contentType);
        response.end(result.content);
        return;
    }
    response.setHeader("Content-Type", "application/json");
    response.end(result.status === 204 ? undefined : JSON.stringify(result.body ?? null));
}
/**
 * Starts listening on `port`, routing every request through `routes`.
 *
 * @param routes the route table.
 * @param service the application state handlers are given.
 * @param port the TCP port to listen on.
 * @param options CORS (default on) and an optional static directory.
 * @returns the Node server, so a caller can close it.
 */
function startServer(routes, service, port, options = {}) {
    const cors = options.cors !== false;
    const server = (0, node_http_1.createServer)(async (request, response) => {
        try {
            send(response, await handle(routes, service, options, request), cors);
        }
        catch (error) {
            send(response, (0, router_1.fail)(500, String(error)), cors);
        }
    });
    server.listen(port);
    return server;
}
//# sourceMappingURL=server.js.map