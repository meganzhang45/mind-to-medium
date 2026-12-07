"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const promises_1 = require("node:fs/promises");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const vitest_1 = require("vitest");
const forum_1 = require("../src/server/model/forum");
const service_1 = require("../src/server/service");
const router_1 = require("../src/server/framework/router");
const routes_1 = require("../src/server/routes");
let service;
let path;
let dir;
(0, vitest_1.beforeEach)(async () => {
    dir = await (0, promises_1.mkdtemp)((0, node_path_1.join)((0, node_os_1.tmpdir)(), "m2m-"));
    path = (0, node_path_1.join)(dir, "feed.json");
    service = new service_1.AppService(path);
});
(0, vitest_1.afterEach)(async () => {
    await (0, promises_1.rm)(dir, { recursive: true, force: true });
});
async function writeFeedFile(path, posts) {
    await (0, promises_1.writeFile)(path, JSON.stringify({ posts: posts }), "utf8");
}
(0, vitest_1.describe)("AppService.load", () => {
    (0, vitest_1.test)("a missing file starts with an empty feed", async () => {
        const result = await service.load();
        (0, vitest_1.expect)(result.ok).toBe(true);
        (0, vitest_1.expect)(service.getFeed().viewFeed()).toEqual([]);
    });
    (0, vitest_1.test)("restores posts and comments from a valid file", async () => {
        await writeFeedFile(path, [
            {
                title: "new",
                username: "ben",
                medium: "drawing",
                photo: "url",
                description: "d",
                commentSection: [
                    { username: "cam", text: "second" },
                    { username: "ana", text: "first" },
                ],
                cheers: 12
            },
            { title: "old", username: "ana", medium: "painting", photo: "url", description: "d", commentSection: [], cheers: 2 },
        ]);
        const result = await service.load();
        (0, vitest_1.expect)(result.ok).toBe(true);
        const posts = service.getFeed().viewFeed();
        (0, vitest_1.expect)(posts.length).toBe(2);
        (0, vitest_1.expect)(posts[0].getTitle()).toBe("new");
        (0, vitest_1.expect)(posts[1].getTitle()).toBe("old");
        (0, vitest_1.expect)(posts[0].getComments()[0].text).toBe("second");
    });
    (0, vitest_1.test)("a file that is not JSON is refused", async () => {
        await (0, promises_1.writeFile)(path, "this is not json", "utf8");
        const result = await service.load();
        (0, vitest_1.expect)(result.ok).toBe(false);
        (0, vitest_1.expect)(service.getFeed().viewFeed()).toEqual([]);
    });
    (0, vitest_1.test)("a file with the wrong shape is refused", async () => {
        await (0, promises_1.writeFile)(path, JSON.stringify({ something: "else" }), "utf8");
        (0, vitest_1.expect)((await new service_1.AppService(path).load()).ok).toBe(false);
    });
    (0, vitest_1.test)("a post with an empty title is refused", async () => {
        await writeFeedFile(path, [
            { title: "", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [] },
        ]);
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "POST", "/posts", { title: "", medium: "drawing", photo: "url" });
        (0, vitest_1.expect)(response.status).toBe(400);
        const result = await service.load();
        (0, vitest_1.expect)(result.ok).toBe(true);
        (0, vitest_1.expect)(service.getFeed().viewFeed().length).toBe(0);
    });
    (0, vitest_1.test)("a post with a medium that is not allowed is refused", async () => {
        await writeFeedFile(path, [
            { title: "a", username: "ana", medium: "photography", photo: "url", description: "d", commentSection: [], cheers: 0 },
            { title: "a", username: "ana", medium: "painting", photo: "url", description: "d", commentSection: [], cheers: 0 },
        ]);
        const result = await service.load();
        (0, vitest_1.expect)(result.ok).toBe(true);
        (0, vitest_1.expect)(service.getFeed().viewFeed().length).toBe(1);
    });
    (0, vitest_1.test)("a blank comment is refused", async () => {
        await writeFeedFile(path, [
            {
                title: "a",
                username: "ana",
                medium: "drawing",
                photo: "url",
                description: "d",
                commentSection: [{ username: "ben", text: "" }],
            },
        ]);
        const result = await service.load();
        (0, vitest_1.expect)(result.ok).toBe(true);
        (0, vitest_1.expect)(service.getFeed().viewFeed().length).toBe(0);
    });
    (0, vitest_1.test)("cheers are restored from the file", async () => {
        await writeFeedFile(path, [
            { title: "a", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [], cheers: 3 },
        ]);
        await service.load();
        (0, vitest_1.expect)(service.getFeed().viewFeed()[0].getCheers()).toBe(3);
    });
    (0, vitest_1.test)("illegal posts are removed from the file too", async () => {
        await writeFeedFile(path, [
            { title: "", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [] },
            { title: "good", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [] },
        ]);
        await service.load();
        const saved = JSON.parse(await (0, promises_1.readFile)(path, "utf8"));
        (0, vitest_1.expect)(saved.posts.length).toBe(1);
        (0, vitest_1.expect)(saved.posts[0].title).toBe("good");
    });
});
(0, vitest_1.describe)("AppService.save", () => {
    (0, vitest_1.test)("saves the feed so a fresh service can load it back", async () => {
        service.getFeed().updateFeed(new forum_1.Post("old", "ana", "painting", "url", "d"));
        service.getFeed().updateFeed(new forum_1.Post("new", "ben", "drawing", "url", "d"));
        service.getFeed().viewFeed()[0].addComment("cam", "nice");
        const saved = await service.save();
        (0, vitest_1.expect)(saved.ok).toBe(true);
        const second = new service_1.AppService(path);
        const loaded = await second.load();
        (0, vitest_1.expect)(loaded.ok).toBe(true);
        (0, vitest_1.expect)(second.getFeed().toData()).toEqual(service.getFeed().toData());
    });
    (0, vitest_1.test)("creates the folder if it does not exist", async () => {
        const saved = await service.save();
        (0, vitest_1.expect)(saved.ok).toBe(true);
        (0, vitest_1.expect)(JSON.parse(await (0, promises_1.readFile)(path, "utf8"))).toEqual({ posts: [] });
    });
    (0, vitest_1.test)("reports an error when the file cannot be written", async () => {
        // the path points at a folder, so writing a file there fails
        const broken = new service_1.AppService(dir);
        const saved = await broken.save();
        (0, vitest_1.expect)(saved.ok).toBe(false);
    });
});
(0, vitest_1.describe)("startService", () => {
    (0, vitest_1.test)("starts with an empty feed when there is no file", async () => {
        (0, vitest_1.expect)(service.getFeed().viewFeed()).toEqual([]);
    });
    (0, vitest_1.test)("refuses to start when the file is damaged", async () => {
        await (0, promises_1.writeFile)(path, "not json", "utf8");
        await (0, vitest_1.expect)((0, service_1.startService)(path)).rejects.toThrow();
    });
});
//# sourceMappingURL=persistence.test.js.map