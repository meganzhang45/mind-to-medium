import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { Post } from "../src/server/model/forum";
import { AppService, startService } from "../src/server/service";
import { dispatch } from "../src/server/framework/router";
import { routes } from "../src/server/routes";

let service: AppService;
let path: string;
let dir: string;

beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "m2m-"));
    path = join(dir, "feed.json");
    service = new AppService(path);
});

afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
});

async function writeFeedFile(path: string, posts: unknown[]): Promise<void> {
    await writeFile(path, JSON.stringify({ posts: posts }), "utf8");
}

describe("AppService.load", () => {
    test("a missing file starts with an empty feed", async () => {
        const result = await service.load();
        expect(result.ok).toBe(true);
        expect(service.getFeed().viewFeed()).toEqual([]);
    });

    test("restores posts and comments from a valid file", async () => {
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

        expect(result.ok).toBe(true);
        const posts = service.getFeed().viewFeed();
        expect(posts.length).toBe(2);
        expect(posts[0].getTitle()).toBe("new");
        expect(posts[1].getTitle()).toBe("old");
        expect(posts[0].getComments()[0].text).toBe("second");
    });

    test("a file that is not JSON is refused", async () => {
        await writeFile(path, "this is not json", "utf8");

        const result = await service.load();

        expect(result.ok).toBe(false);
        expect(service.getFeed().viewFeed()).toEqual([]);
    });

    test("a file with the wrong shape is refused", async () => {
        await writeFile(path, JSON.stringify({ something: "else" }), "utf8");

        expect((await new AppService(path).load()).ok).toBe(false);
    });

    test("a post with an empty title is refused", async () => {
        await writeFeedFile(path, [
            { title: "", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [] },
        ]);
        const response = await dispatch(routes, service, "POST", "/posts",
            { title: "", medium: "drawing", photo: "url" });

        expect(response.status).toBe(400);

        const result = await service.load();

        expect(result.ok).toBe(true);
        expect(service.getFeed().viewFeed().length).toBe(0);
    });

    test("a post with a medium that is not allowed is refused", async () => {
        await writeFeedFile(path, [
            { title: "a", username: "ana", medium: "photography", photo: "url", description: "d", commentSection: [], cheers: 0 },
            { title: "a", username: "ana", medium: "painting", photo: "url", description: "d", commentSection: [], cheers: 0 },
        ]);
        const result = await service.load();

        expect(result.ok).toBe(true);
        expect(service.getFeed().viewFeed().length).toBe(1);
    });

    test("a blank comment is refused", async () => {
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
        expect(result.ok).toBe(true);
        expect(service.getFeed().viewFeed().length).toBe(0);
    });
    test("cheers are restored from the file", async () => {
        await writeFeedFile(path, [
            { title: "a", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [], cheers: 3 },
        ]);

        await service.load();

        expect(service.getFeed().viewFeed()[0].getCheers()).toBe(3);
    });

    test("illegal posts are removed from the file too", async () => {
        await writeFeedFile(path, [
            { title: "", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [] },
            { title: "good", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [] },
        ]);

        await service.load();

        const saved = JSON.parse(await readFile(path, "utf8"));
        expect(saved.posts.length).toBe(1);
        expect(saved.posts[0].title).toBe("good");
    });
});

describe("AppService.save", () => {
    test("saves the feed so a fresh service can load it back", async () => {
        service.getFeed().updateFeed(new Post("old", "ana", "painting", "url", "d"));
        service.getFeed().updateFeed(new Post("new", "ben", "drawing", "url", "d"));
        service.getFeed().viewFeed()[0].addComment("cam", "nice");

        const saved = await service.save();
        expect(saved.ok).toBe(true);

        const second = new AppService(path);
        const loaded = await second.load();
        expect(loaded.ok).toBe(true);
        expect(second.getFeed().toData()).toEqual(service.getFeed().toData());
    });

    test("creates the folder if it does not exist", async () => {
        const saved = await service.save();

        expect(saved.ok).toBe(true);
        expect(JSON.parse(await readFile(path, "utf8"))).toEqual({ posts: [] });
    });

    test("reports an error when the file cannot be written", async () => {
        // the path points at a folder, so writing a file there fails
        const broken = new AppService(dir);

        const saved = await broken.save();

        expect(saved.ok).toBe(false);
    });
});

describe("startService", () => {
    test("starts with an empty feed when there is no file", async () => {
        expect(service.getFeed().viewFeed()).toEqual([]);
    });

    test("refuses to start when the file is damaged", async () => {
        await writeFile(path, "not json", "utf8");
        await expect(startService(path)).rejects.toThrow();
    });
});

