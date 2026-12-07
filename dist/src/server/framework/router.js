"use strict";
/**
 * The course-provided REST framework, as used in Labs 3 and 4. You will not
 * need this until Phase 2 of the project, when you implement your server.
 *
 * A handler is a function that processes a request record into a response record. The
 * framework matches a URL to a route, pulls out
 * path parameters and query parameters, and (in `server.ts`) listens for HTTP
 * requests.
 *
 * You should not need to change anything in this directory.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.respond = respond;
exports.fail = fail;
exports.notImplemented = notImplemented;
exports.pathOf = pathOf;
exports.matchPattern = matchPattern;
exports.parseQuery = parseQuery;
exports.dispatch = dispatch;
exports.findRoute = findRoute;
/**
 * Success response.
 *
 * @param status the HTTP status code, usually 200 or 201.
 * @param body the JSON-serialisable body of the response.
 * @returns a response record to return from a handler.
 */
function respond(status, body) {
    return { status: status, body: body };
}
/**
 * Failure response, carrying the standard error body.
 *
 * @param status the HTTP status error code.
 * @param message the error message.
 * @returns a response record to return from a handler.
 */
function fail(status, message) {
    const body = { error: message };
    return { status: status, body: body };
}
/**
 * Default response handler for an unwritten endpoint.
 */
function notImplemented(name) {
    return Promise.resolve(fail(501, name + " is not implemented"));
}
/**
 * Gets the path part of a URL, without its query string.
 */
function pathOf(url) {
    const index = url.indexOf("?");
    return index < 0 ? url : url.slice(0, index);
}
/**
 * Gets the non-empty segments of a path: "/a//b/" gives ["a", "b"].
 */
function segmentsOf(path) {
    return path.split("/").filter((segment) => segment !== "");
}
/**
 * Matches a path against a route pattern.
 *
 * @param pattern a route pattern such as "/stations/:id/readings".
 * @param path a request path such as "/stations/tofino/readings".
 * @returns the captured `:name` parameters when the path matches; undefined
 *   when it does not.
 */
function matchPattern(pattern, path) {
    const patternParts = segmentsOf(pattern);
    const pathParts = segmentsOf(path);
    if (patternParts.length !== pathParts.length) {
        return undefined;
    }
    const params = {};
    for (const [index, part] of patternParts.entries()) {
        const actual = pathParts[index];
        if (part.startsWith(":")) {
            params[part.slice(1)] = decodeURIComponent(actual);
        }
        else if (part !== actual) {
            return undefined;
        }
    }
    return params;
}
/**
 * The query-string parameters of a URL, as strings.
 * A repeated parameter only reports its last value.
 */
function parseQuery(url) {
    const index = url.indexOf("?");
    if (index < 0) {
        return {};
    }
    const query = {};
    for (const [key, value] of new URLSearchParams(url.slice(index + 1))) {
        query[key] = value;
    }
    return query;
}
/**
 * Routes one request to the first matching handler and returns its response.
 *
 * A URL that matches no route is a 404. A handler that throws (synchronously
 * or by rejecting) is a 500.
 *
 * @param routes the route table.
 * @param service the application state handlers are given.
 * @param method the request method.
 * @param url the request path plus query string, e.g. "/stations/x?day=3".
 * @param body the parsed JSON body, or undefined.
 */
async function dispatch(routes, service, method, url, body) {
    const path = pathOf(url);
    const match = findRoute(routes, method, path);
    if (match === undefined) {
        return fail(404, "no route matches " + method + " " + path);
    }
    const request = { method, path, params: match.params, query: parseQuery(url), body };
    return await match.route.handler(request, service);
}
/**
 * Finds the first route matching `method` and `path`,
 * with its captured parameters, or undefined.
 */
function findRoute(routes, method, path) {
    for (const route of routes) {
        if (route.method !== method) {
            continue;
        }
        const params = matchPattern(route.pattern, path);
        if (params !== undefined) {
            return { route: route, params: params };
        }
    }
    return undefined;
}
//# sourceMappingURL=router.js.map