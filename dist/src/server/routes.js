"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routes = void 0;
const handlers_1 = require("./handlers");
/**
 * The route table: which handler answers which method and path.
 */
exports.routes = [
    { method: "GET", pattern: "/health", handler: handlers_1.getHealth },
    { method: "GET", pattern: "/posts", handler: handlers_1.getPosts },
    { method: "POST", pattern: "/posts", handler: handlers_1.createPost },
    { method: "POST", pattern: "/posts/:id/comments", handler: handlers_1.createComment },
];
//# sourceMappingURL=routes.js.map