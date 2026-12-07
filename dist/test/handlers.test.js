"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const promises_1 = require("node:fs/promises");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const vitest_1 = require("vitest");
const router_1 = require("../src/server/framework/router");
const forum_1 = require("../src/server/model/forum");
const routes_1 = require("../src/server/routes");
const service_1 = require("../src/server/service");
let service;
let path;
let dir;
(0, vitest_1.beforeEach)(async () => {
    dir = await (0, promises_1.mkdtemp)((0, node_path_1.join)((0, node_os_1.tmpdir)(), "m2m-"));
    path = (0, node_path_1.join)(dir, "feed.json");
    service = new service_1.AppService(path, "test");
});
(0, vitest_1.afterEach)(async () => {
    await (0, promises_1.rm)(dir, { recursive: true, force: true });
});
const newPost = { title: "Study", username: "ana", medium: "drawing", photo: "url", description: "WIP" };
(0, vitest_1.describe)("Story 1: view the feed", () => {
    (0, vitest_1.test)("GET /posts returns the posts, newest first", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "old", medium: "painting", photo: "url" });
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "new", medium: "drawing", photo: "url" });
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/posts", undefined);
        (0, vitest_1.expect)(response.status).toBe(200);
        const body = response.body;
        (0, vitest_1.expect)(body.length).toBe(2);
        (0, vitest_1.expect)(body[0].title).toBe("new");
        (0, vitest_1.expect)(body[1].title).toBe("old");
    });
    (0, vitest_1.test)("an unknown route is a 404 with an error body", async () => {
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/nothing", undefined);
        (0, vitest_1.expect)(response.status).toBe(404);
        (0, vitest_1.expect)(response.body).toHaveProperty("error");
    });
});
(0, vitest_1.describe)("Story 2: upload a post", () => {
    (0, vitest_1.test)("POST /posts creates the post", async () => {
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", newPost);
        (0, vitest_1.expect)(response.status).toBe(201);
        (0, vitest_1.expect)(response.body).toEqual({
            id: 1,
            title: "Study",
            username: "ana",
            medium: "drawing",
            photo: "url",
            description: "WIP",
            comments: [],
            cheers: 0,
        });
    });
    (0, vitest_1.test)("a missing username becomes Anonymous", async () => {
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", {
            title: "Study",
            medium: "drawing",
            photo: "url",
        });
        (0, vitest_1.expect)(response.status).toBe(201);
        (0, vitest_1.expect)(response.body).toHaveProperty("username", "Anonymous");
    });
    (0, vitest_1.test)("an empty title is a 400 and no post is added", async () => {
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", {
            title: "",
            medium: "drawing",
            photo: "url",
        });
        (0, vitest_1.expect)(response.status).toBe(400);
        (0, vitest_1.expect)(response.body).toHaveProperty("error");
        (0, vitest_1.expect)(service.getFeed().viewFeed()).toEqual([]);
    });
    (0, vitest_1.test)("a medium that is not allowed is a 400", async () => {
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", {
            title: "a",
            medium: "photography",
            photo: "url",
        });
        (0, vitest_1.expect)(response.status).toBe(400);
        (0, vitest_1.expect)(response.body).toHaveProperty("error");
    });
    (0, vitest_1.test)("a body of the wrong shape is a 400", async () => {
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: 5 });
        (0, vitest_1.expect)(response.status).toBe(400);
        (0, vitest_1.expect)(response.body).toHaveProperty("error");
    });
});
(0, vitest_1.describe)("Story 3: filter by medium", () => {
    (0, vitest_1.test)("GET /posts?medium=painting returns only paintings", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "p1", medium: "painting", photo: "url" });
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "d1", medium: "drawing", photo: "url" });
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "p2", medium: "painting", photo: "url" });
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/posts?medium=painting", undefined);
        (0, vitest_1.expect)(response.status).toBe(200);
        const body = response.body;
        (0, vitest_1.expect)(body.length).toBe(2);
        (0, vitest_1.expect)(body[0].title).toBe("p2");
        (0, vitest_1.expect)(body[1].title).toBe("p1");
    });
    (0, vitest_1.test)("a medium with no posts gives an empty list", async () => {
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/posts?medium=sculpture", undefined);
        (0, vitest_1.expect)(response.status).toBe(200);
        (0, vitest_1.expect)(response.body).toEqual([]);
    });
    (0, vitest_1.test)("a medium that is not allowed is a 400", async () => {
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/posts?medium=photography", undefined);
        (0, vitest_1.expect)(response.status).toBe(400);
        (0, vitest_1.expect)(response.body).toHaveProperty("error");
    });
});
(0, vitest_1.describe)("Story 4: comment on a post", () => {
    (0, vitest_1.test)("POST /posts/:id/comments adds the comment", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", newPost);
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/1/comments", {
            username: "ben",
            text: "love it",
        });
        (0, vitest_1.expect)(response.status).toBe(201);
        (0, vitest_1.expect)(response.body).toHaveProperty("comments", [{ username: "ben", text: "love it" }]);
    });
    (0, vitest_1.test)("comments are shown newest first", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", newPost);
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/1/comments", { username: "ben", text: "first" });
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/1/comments", { username: "cam", text: "second" });
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/posts", undefined);
        const body = response.body;
        (0, vitest_1.expect)(body[0].comments[0].text).toBe("second");
        (0, vitest_1.expect)(body[0].comments[1].text).toBe("first");
    });
    (0, vitest_1.test)("a blank comment is a 400 and nothing is added", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", newPost);
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/1/comments", { text: "" });
        (0, vitest_1.expect)(response.status).toBe(400);
        (0, vitest_1.expect)(response.body).toHaveProperty("error");
        (0, vitest_1.expect)(service.getFeed().viewFeed()[0].getComments()).toEqual([]);
    });
    (0, vitest_1.test)("an unknown post id is a 404", async () => {
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/99/comments", { text: "hi" });
        (0, vitest_1.expect)(response.status).toBe(404);
        (0, vitest_1.expect)(response.body).toHaveProperty("error");
    });
});
(0, vitest_1.describe)("Story 5: posts are saved", () => {
    (0, vitest_1.test)("a created post and a comment are written to the file", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", newPost);
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/1/comments", { username: "ben", text: "nice" });
        const restarted = new service_1.AppService(path);
        await restarted.load();
        (0, vitest_1.expect)(restarted.getFeed().toData()).toEqual(service.getFeed().toData());
    });
    (0, vitest_1.test)("a failed save is a 500 with an error body", async () => {
        // the path is a folder, so the file cannot be written
        const broken = new service_1.AppService(dir);
        const response = await (0, router_1.dispatch)(routes_1.routes, broken, "POST", "/posts", newPost);
        (0, vitest_1.expect)(response.status).toBe(500);
        (0, vitest_1.expect)(response.body).toHaveProperty("error");
    });
    (0, vitest_1.test)("a rejected post does not touch the save file", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "", medium: "drawing", photo: "url" });
        const restarted = new service_1.AppService(path);
        const loaded = await restarted.load();
        (0, vitest_1.expect)(loaded.ok).toBe(true);
        (0, vitest_1.expect)(restarted.getFeed().viewFeed()).toEqual([]);
    });
});
(0, vitest_1.describe)("Story 6: posts are restored", () => {
    (0, vitest_1.test)("posts, comments and ids come back after a restart", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", newPost);
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "Second", medium: "painting", photo: "url" });
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/1/comments", { username: "ben", text: "nice" });
        const restarted = new service_1.AppService(path);
        await restarted.load();
        const response = await (0, router_1.dispatch)(routes_1.routes, restarted, "GET", "/posts", undefined);
        (0, vitest_1.expect)(response.body).toEqual((await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/posts", undefined)).body);
        // a comment on a restored post still works
        const commented = await (0, router_1.dispatch)(routes_1.routes, restarted, "POST", "/posts/2/comments", { text: "hi" });
        (0, vitest_1.expect)(commented.status).toBe(201);
        // a new post after a restart gets the next id, not a repeated one
        const created = await (0, router_1.dispatch)(routes_1.routes, restarted, "POST", "/posts", newPost);
        (0, vitest_1.expect)(created.body).toHaveProperty("id", 3);
        // an id that never existed is still a 404
        const missing = await (0, router_1.dispatch)(routes_1.routes, restarted, "POST", "/posts/99/comments", { text: "hi" });
        (0, vitest_1.expect)(missing.status).toBe(404);
    });
    (0, vitest_1.test)("a damaged save file is refused and the feed stays empty", async () => {
        await (0, promises_1.writeFile)(path, "not json", "utf8");
        const loaded = await service.load();
        (0, vitest_1.expect)(loaded.ok).toBe(false);
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/posts", undefined);
        (0, vitest_1.expect)(response.body).toEqual([]);
    });
});
(0, vitest_1.describe)("Story 7: cheer a post", () => {
    (0, vitest_1.test)("POST /posts/:id/cheers adds a cheer", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", newPost);
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/1/cheers", undefined);
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/1/cheers", undefined);
        (0, vitest_1.expect)(response.status).toBe(200);
        (0, vitest_1.expect)(response.body).toHaveProperty("cheers", 2);
    });
    (0, vitest_1.test)("each post shows its own cheer count in the feed", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", newPost);
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", newPost);
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/1/cheers", undefined);
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/posts", undefined);
        const body = response.body;
        (0, vitest_1.expect)(body.find((p) => p.id === 1)?.cheers).toBe(1);
        (0, vitest_1.expect)(body.find((p) => p.id === 2)?.cheers).toBe(0);
    });
    (0, vitest_1.test)("cheers survive a restart", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", newPost);
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/1/cheers", undefined);
        const restarted = new service_1.AppService(path);
        await restarted.load();
        (0, vitest_1.expect)(restarted.getFeed().viewFeed()[0].getCheers()).toBe(1);
    });
    (0, vitest_1.test)("cheering a post that does not exist is a 404 and records nothing", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", newPost);
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/99/cheers", undefined);
        (0, vitest_1.expect)(response.status).toBe(404);
        (0, vitest_1.expect)(response.body).toHaveProperty("error");
        (0, vitest_1.expect)(service.getFeed().viewFeed()[0].getCheers()).toBe(0);
    });
    (0, vitest_1.test)("a failed save is a 500", async () => {
        // the path is a folder, so the file cannot be written
        const broken = new service_1.AppService(dir);
        broken.getFeed().updateFeed(new forum_1.Post("Study", "ana", "drawing", "url", "WIP"));
        const response = await (0, router_1.dispatch)(routes_1.routes, broken, "POST", "/posts/1/cheers", undefined);
        (0, vitest_1.expect)(response.status).toBe(500);
        (0, vitest_1.expect)(response.body).toHaveProperty("error");
    });
});
(0, vitest_1.describe)("Story 8: top posts", () => {
    (0, vitest_1.test)("GET /posts/top lists posts most cheered first", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "quiet", medium: "drawing", photo: "url" });
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "popular", medium: "drawing", photo: "url" });
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/2/cheers", undefined);
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts/2/cheers", undefined);
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/posts/top", undefined);
        (0, vitest_1.expect)(response.status).toBe(200);
        const body = response.body;
        (0, vitest_1.expect)(body[0].title).toBe("popular");
        (0, vitest_1.expect)(body[1].title).toBe("quiet");
    });
    (0, vitest_1.test)("equal cheers: the post made first comes first", async () => {
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "earlier", medium: "drawing", photo: "url" });
        await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "later", medium: "drawing", photo: "url" });
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/posts/top", undefined);
        const body = response.body;
        (0, vitest_1.expect)(body[0].title).toBe("earlier");
        (0, vitest_1.expect)(body[1].title).toBe("later");
    });
    (0, vitest_1.test)("is an empty list when there are no posts", async () => {
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/posts/top", undefined);
        (0, vitest_1.expect)(response.status).toBe(200);
        (0, vitest_1.expect)(response.body).toEqual([]);
    });
});
//# sourceMappingURL=handlers.test.js.map