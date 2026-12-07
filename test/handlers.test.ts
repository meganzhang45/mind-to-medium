import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { dispatch } from "../src/server/framework/router";
import { Post } from "../src/server/model/forum";
import { routes } from "../src/server/routes";
import { AppService } from "../src/server/service";

let service: AppService;
let path: string;
let dir: string;

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), "m2m-"));
	path = join(dir, "feed.json");
	service = new AppService(path, "test");
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

const newPost = { title: "Study", username: "ana", medium: "drawing", photo: "url", description: "WIP" };

describe("Story 1: view the feed", () => {
	test("GET /posts returns the posts, newest first", async () => {
		await dispatch(routes, service, "POST", "/posts", { title: "old", medium: "painting", photo: "url" });
		await dispatch(routes, service, "POST", "/posts", { title: "new", medium: "drawing", photo: "url" });

		const response = await dispatch(routes, service, "GET", "/posts", undefined);

		expect(response.status).toBe(200);
		const body = response.body as { title: string }[];
		expect(body.length).toBe(2);
		expect(body[0].title).toBe("new");
		expect(body[1].title).toBe("old");
	});

	test("an unknown route is a 404 with an error body", async () => {
		const response = await dispatch(routes, service, "GET", "/nothing", undefined);

		expect(response.status).toBe(404);
		expect(response.body).toHaveProperty("error");
	});
});

describe("Story 2: upload a post", () => {
	test("POST /posts creates the post", async () => {
		const response = await dispatch(routes, service, "POST", "/posts", newPost);

		expect(response.status).toBe(201);
		expect(response.body).toEqual({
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

	test("a missing username becomes Anonymous", async () => {
		const response = await dispatch(routes, service, "POST", "/posts", {
			title: "Study",
			medium: "drawing",
			photo: "url",
		});

		expect(response.status).toBe(201);
		expect(response.body).toHaveProperty("username", "Anonymous");
	});

	test("an empty title is a 400 and no post is added", async () => {
		const response = await dispatch(routes, service, "POST", "/posts", {
			title: "",
			medium: "drawing",
			photo: "url",
		});

		expect(response.status).toBe(400);
		expect(response.body).toHaveProperty("error");
		expect(service.getFeed().viewFeed()).toEqual([]);
	});

	test("a medium that is not allowed is a 400", async () => {
		const response = await dispatch(routes, service, "POST", "/posts", {
			title: "a",
			medium: "photography",
			photo: "url",
		});

		expect(response.status).toBe(400);
		expect(response.body).toHaveProperty("error");
	});

	test("a body of the wrong shape is a 400", async () => {
		const response = await dispatch(routes, service, "POST", "/posts", { title: 5 });

		expect(response.status).toBe(400);
		expect(response.body).toHaveProperty("error");
	});
});

describe("Story 3: filter by medium", () => {
	test("GET /posts?medium=painting returns only paintings", async () => {
		await dispatch(routes, service, "POST", "/posts", { title: "p1", medium: "painting", photo: "url" });
		await dispatch(routes, service, "POST", "/posts", { title: "d1", medium: "drawing", photo: "url" });
		await dispatch(routes, service, "POST", "/posts", { title: "p2", medium: "painting", photo: "url" });

		const response = await dispatch(routes, service, "GET", "/posts?medium=painting", undefined);

		expect(response.status).toBe(200);
		const body = response.body as { title: string }[];
		expect(body.length).toBe(2);
		expect(body[0].title).toBe("p2");
		expect(body[1].title).toBe("p1");
	});

	test("a medium with no posts gives an empty list", async () => {
		const response = await dispatch(routes, service, "GET", "/posts?medium=sculpture", undefined);

		expect(response.status).toBe(200);
		expect(response.body).toEqual([]);
	});

	test("a medium that is not allowed is a 400", async () => {
		const response = await dispatch(routes, service, "GET", "/posts?medium=photography", undefined);

		expect(response.status).toBe(400);
		expect(response.body).toHaveProperty("error");
	});
});

describe("Story 4: comment on a post", () => {
	test("POST /posts/:id/comments adds the comment", async () => {
		await dispatch(routes, service, "POST", "/posts", newPost);

		const response = await dispatch(routes, service, "POST", "/posts/1/comments", {
			username: "ben",
			text: "love it",
		});

		expect(response.status).toBe(201);
		expect(response.body).toHaveProperty("comments", [{ username: "ben", text: "love it" }]);
	});

	test("comments are shown newest first", async () => {
		await dispatch(routes, service, "POST", "/posts", newPost);
		await dispatch(routes, service, "POST", "/posts/1/comments", { username: "ben", text: "first" });
		await dispatch(routes, service, "POST", "/posts/1/comments", { username: "cam", text: "second" });

		const response = await dispatch(routes, service, "GET", "/posts", undefined);

		const body = response.body as { comments: { text: string }[] }[];
		expect(body[0].comments[0].text).toBe("second");
		expect(body[0].comments[1].text).toBe("first");
	});

	test("a blank comment is a 400 and nothing is added", async () => {
		await dispatch(routes, service, "POST", "/posts", newPost);

		const response = await dispatch(routes, service, "POST", "/posts/1/comments", { text: "" });

		expect(response.status).toBe(400);
		expect(response.body).toHaveProperty("error");
		expect(service.getFeed().viewFeed()[0].getComments()).toEqual([]);
	});

	test("an unknown post id is a 404", async () => {
		const response = await dispatch(routes, service, "POST", "/posts/99/comments", { text: "hi" });

		expect(response.status).toBe(404);
		expect(response.body).toHaveProperty("error");
	});
});

describe("Story 5: posts are saved", () => {
	test("a created post and a comment are written to the file", async () => {
		await dispatch(routes, service, "POST", "/posts", newPost);
		await dispatch(routes, service, "POST", "/posts/1/comments", { username: "ben", text: "nice" });

		const restarted = new AppService(path);
		await restarted.load();

		expect(restarted.getFeed().toData()).toEqual(service.getFeed().toData());
	});

	test("a failed save is a 500 with an error body", async () => {
		// the path is a folder, so the file cannot be written
		const broken = new AppService(dir);

		const response = await dispatch(routes, broken, "POST", "/posts", newPost);

		expect(response.status).toBe(500);
		expect(response.body).toHaveProperty("error");
	});

	test("a rejected post does not touch the save file", async () => {
		await dispatch(routes, service, "POST", "/posts", { title: "", medium: "drawing", photo: "url" });

		const restarted = new AppService(path);
		const loaded = await restarted.load();

		expect(loaded.ok).toBe(true);
		expect(restarted.getFeed().viewFeed()).toEqual([]);
	});
});

describe("Story 6: posts are restored", () => {
	test("posts, comments and ids come back after a restart", async () => {
		await dispatch(routes, service, "POST", "/posts", newPost);
		await dispatch(routes, service, "POST", "/posts", { title: "Second", medium: "painting", photo: "url" });
		await dispatch(routes, service, "POST", "/posts/1/comments", { username: "ben", text: "nice" });

		const restarted = new AppService(path);
		await restarted.load();
		const response = await dispatch(routes, restarted, "GET", "/posts", undefined);

		expect(response.body).toEqual((await dispatch(routes, service, "GET", "/posts", undefined)).body);

		// a comment on a restored post still works
		const commented = await dispatch(routes, restarted, "POST", "/posts/2/comments", { text: "hi" });
		expect(commented.status).toBe(201);

		// a new post after a restart gets the next id, not a repeated one
		const created = await dispatch(routes, restarted, "POST", "/posts", newPost);
		expect(created.body).toHaveProperty("id", 3);

		// an id that never existed is still a 404
		const missing = await dispatch(routes, restarted, "POST", "/posts/99/comments", { text: "hi" });
		expect(missing.status).toBe(404);
	});

	test("a damaged save file is refused and the feed stays empty", async () => {
		await writeFile(path, "not json", "utf8");

		const loaded = await service.load();

		expect(loaded.ok).toBe(false);
		const response = await dispatch(routes, service, "GET", "/posts", undefined);
		expect(response.body).toEqual([]);
	});
});

describe("Story 7: cheer a post", () => {
	test("POST /posts/:id/cheers adds a cheer", async () => {
		await dispatch(routes, service, "POST", "/posts", newPost);
		await dispatch(routes, service, "POST", "/posts/1/cheers", undefined);
		const response = await dispatch(routes, service, "POST", "/posts/1/cheers", undefined);

		expect(response.status).toBe(200);
		expect(response.body).toHaveProperty("cheers", 2);
	});

	test("each post shows its own cheer count in the feed", async () => {
		await dispatch(routes, service, "POST", "/posts", newPost);
		await dispatch(routes, service, "POST", "/posts", newPost);
		await dispatch(routes, service, "POST", "/posts/1/cheers", undefined);

		const response = await dispatch(routes, service, "GET", "/posts", undefined);
		const body = response.body as { id: number; cheers: number }[];

		expect(body.find((p) => p.id === 1)?.cheers).toBe(1);
		expect(body.find((p) => p.id === 2)?.cheers).toBe(0);
	});

	test("cheers survive a restart", async () => {
		await dispatch(routes, service, "POST", "/posts", newPost);
		await dispatch(routes, service, "POST", "/posts/1/cheers", undefined);

		const restarted = new AppService(path);
		await restarted.load();

		expect(restarted.getFeed().viewFeed()[0].getCheers()).toBe(1);
	});

	test("cheering a post that does not exist is a 404 and records nothing", async () => {
		await dispatch(routes, service, "POST", "/posts", newPost);

		const response = await dispatch(routes, service, "POST", "/posts/99/cheers", undefined);

		expect(response.status).toBe(404);
		expect(response.body).toHaveProperty("error");
		expect(service.getFeed().viewFeed()[0].getCheers()).toBe(0);
	});

	test("a failed save is a 500", async () => {
		// the path is a folder, so the file cannot be written
		const broken = new AppService(dir);
		broken.getFeed().updateFeed(new Post("Study", "ana", "drawing", "url", "WIP"));

		const response = await dispatch(routes, broken, "POST", "/posts/1/cheers", undefined);

		expect(response.status).toBe(500);
		expect(response.body).toHaveProperty("error");
	});
});

describe("Story 8: top posts", () => {
	test("GET /posts/top lists posts most cheered first", async () => {
		await dispatch(routes, service, "POST", "/posts", { title: "quiet", medium: "drawing", photo: "url" });
		await dispatch(routes, service, "POST", "/posts", { title: "popular", medium: "drawing", photo: "url" });
		await dispatch(routes, service, "POST", "/posts/2/cheers", undefined);
		await dispatch(routes, service, "POST", "/posts/2/cheers", undefined);

		const response = await dispatch(routes, service, "GET", "/posts/top", undefined);

		expect(response.status).toBe(200);
		const body = response.body as { title: string }[];
		expect(body[0].title).toBe("popular");
		expect(body[1].title).toBe("quiet");
	});

	test("equal cheers: the post made first comes first", async () => {
		await dispatch(routes, service, "POST", "/posts", { title: "earlier", medium: "drawing", photo: "url" });
		await dispatch(routes, service, "POST", "/posts", { title: "later", medium: "drawing", photo: "url" });

		const response = await dispatch(routes, service, "GET", "/posts/top", undefined);

		const body = response.body as { title: string }[];
		expect(body[0].title).toBe("earlier");
		expect(body[1].title).toBe("later");
	});

	test("is an empty list when there are no posts", async () => {
		const response = await dispatch(routes, service, "GET", "/posts/top", undefined);

		expect(response.status).toBe(200);
		expect(response.body).toEqual([]);
	});
});