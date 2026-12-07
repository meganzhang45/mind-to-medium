"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routes = void 0;
const handlers_1 = require("./handlers");
exports.routes = [
    { method: "GET", pattern: "/health", handler: handlers_1.getHealth },
    { method: "GET", pattern: "/posts", handler: handlers_1.getPosts },
    { method: "GET", pattern: "/posts/top", handler: handlers_1.getTopPosts },
    { method: "POST", pattern: "/posts", handler: handlers_1.createPost },
    { method: "POST", pattern: "/posts/:id/comments", handler: handlers_1.createComment },
    { method: "POST", pattern: "/posts/:id/cheers", handler: handlers_1.cheerPost },
];
//# sourceMappingURL=routes.js.map