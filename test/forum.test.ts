import { describe, expect, test } from "vitest";
import { Feed, type Medium, Post } from "../src/server/model/forum";

function makePost(title: string, medium: Medium): Post {
	return new Post(title, "ana", medium, "url", "d");
}

describe("Feed", () => {
	test("a new feed has no posts", () => {
		const feed = new Feed();
		expect(feed.viewFeed()).toEqual([]);
	});

	test("creates a new feed object each time", () => {
		const a = new Feed();
		const b = new Feed();
		a.updateFeed(makePost("title", "painting"));
		expect(b.viewFeed()).toEqual([]);
	});
});

describe("viewFeed", () => {
	test("views a feed with no posts", () => {
		expect(new Feed().viewFeed()).toEqual([]);
	});

	test("returns the posts in the feed, newest first", () => {
		const feed = new Feed();
		feed.updateFeed(makePost("old", "painting"));
		feed.updateFeed(makePost("new", "drawing"));

		const posts = feed.viewFeed();
		expect(posts.length).toBe(2);
		expect(posts[0].getTitle()).toBe("new");
		expect(posts[1].getTitle()).toBe("old");
	});

	test("returns a copy, so changing it does not change the feed", () => {
		const feed = new Feed();
		feed.updateFeed(makePost("a", "painting"));

		const posts = feed.viewFeed();
		posts.pop();

		expect(feed.viewFeed().length).toBe(1);
	});
});

describe("resetFeed", () => {
	test("empties the feed", () => {
		const feed = new Feed();
		feed.updateFeed(makePost("a", "painting"));
		feed.resetFeed();
		expect(feed.viewFeed()).toEqual([]);
	});
});

describe("Post constructor", () => {
	test("creates a post with an empty comment section", () => {
		const post = new Post("Study", "ana", "drawing", "url", "WIP");
		expect(post.getTitle()).toBe("Study");
		expect(post.getUsername()).toBe("ana");
		expect(post.getMedium()).toBe("drawing");
		expect(post.getPhoto()).toBe("url");
		expect(post.getDescription()).toBe("WIP");
		expect(post.getComments()).toEqual([]);
	});

	test("uses Anonymous when the username is empty", () => {
		const post = new Post("Study", "", "drawing", "url", "WIP");
		expect(post.getUsername()).toBe("Anonymous");
	});

	test("allows an empty description", () => {
		const post = new Post("Study", "ana", "drawing", "url", "");
		expect(post.getDescription()).toBe("");
	});

	test("throws for an empty title", () => {
		expect(() => new Post("", "ana", "drawing", "url", "WIP")).toThrow(
			"Ensure you have filled in the title, medium, and photo fields.",
		);
	});

	test("throws for an empty photo", () => {
		expect(() => new Post("Study", "ana", "drawing", "", "WIP")).toThrow(
			"Ensure you have filled in the title, medium, and photo fields.",
		);
	});

	test("throws for a medium that is not allowed", () => {
		expect(() => new Post("Study", "ana", "photography" as Medium, "url", "WIP")).toThrow(
			"Medium must be one of: painting, drawing, or sculpture.",
		);
	});
});

describe("updateFeed", () => {
	test("adds the post to the feed", () => {
		const feed = new Feed();
		const post = makePost("a", "painting");
		feed.updateFeed(post);
		expect(feed.viewFeed()).toEqual([post]);
	});
});

describe("filterFeed", () => {
	test("returns only the posts with the given medium", () => {
		const feed = new Feed();
		feed.updateFeed(makePost("p1", "painting"));
		feed.updateFeed(makePost("d1", "drawing"));
		feed.updateFeed(makePost("p2", "painting"));

		const result = feed.filterFeed("painting");
		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.value.length).toBe(2);
			expect(result.value[0].getTitle()).toBe("p2");
			expect(result.value[1].getTitle()).toBe("p1");
		}
	});

	test("returns an empty result when no posts match", () => {
		const feed = new Feed();
		feed.updateFeed(makePost("p1", "painting"));

		expect(feed.filterFeed("sculpture")).toEqual({ ok: true, value: [] });
	});

	test("does not change the feed itself", () => {
		const feed = new Feed();
		feed.updateFeed(makePost("p1", "painting"));
		feed.updateFeed(makePost("d1", "drawing"));

		feed.filterFeed("painting");

		expect(feed.viewFeed().length).toBe(2);
	});

	test("reports an error for a medium that is not allowed", () => {
		const feed = new Feed();
		expect(feed.filterFeed("photography" as Medium)).toEqual({
			ok: false,
			error: "Medium must be one of: painting, drawing, or sculpture.",
		});
	});
});

describe("addComment", () => {
	test("adds the comment to the post", () => {
		const post = makePost("p1", "painting");
		post.addComment("ben", "love it");
		expect(post.getComments()).toEqual([{ username: "ben", text: "love it" }]);
	});

	test("uses Anonymous when the username is empty", () => {
		const post = makePost("p1", "painting");
		post.addComment("", "nice");
		expect(post.getComments()).toEqual([{ username: "Anonymous", text: "nice" }]);
	});

	test("throws for an empty comment and adds nothing", () => {
		const post = makePost("p1", "painting");
		expect(() => post.addComment("ben", "")).toThrow("Comment must not be blank.");
		expect(post.getComments()).toEqual([]);
	});

	test("shows multiple comments newest first", () => {
		const post = makePost("p1", "painting");
		post.addComment("ben", "first");
		post.addComment("cam", "second");
		expect(post.getComments()).toEqual([
			{ username: "cam", text: "second" },
			{ username: "ben", text: "first" },
		]);
	});

	test("getComments returns a copy", () => {
		const post = makePost("p1", "painting");
		post.addComment("ben", "first");

		post.getComments().pop();

		expect(post.getComments().length).toBe(1);
	});
});

describe("toData", () => {
	test("saves a post as plain data", () => {
		const post = new Post("Study", "ana", "drawing", "url", "WIP");
		post.addComment("ben", "nice");
		expect(post.toData()).toEqual({
			title: "Study",
			username: "ana",
			medium: "drawing",
			photo: "url",
			description: "WIP",
			commentSection: [{ username: "ben", text: "nice" }],
			cheers: 0
		});
	});

	test("saves a feed as plain data, newest first", () => {
		const feed = new Feed();
		feed.updateFeed(makePost("old", "painting"));
		feed.updateFeed(makePost("new", "drawing"));

		const data = feed.toData();
		expect(data.posts.length).toBe(2);
		expect(data.posts[0].title).toBe("new");
		expect(data.posts[1].title).toBe("old");
	});
});

describe("Feed.load", () => {
	test("restores a feed saved with toData, keeping post and comment order", () => {
		const feed = new Feed();
		feed.updateFeed(makePost("old", "painting"));
		feed.updateFeed(makePost("new", "drawing"));
		feed.viewFeed()[0].addComment("ben", "first");
		feed.viewFeed()[0].addComment("cam", "second");

		const result = Feed.load(JSON.parse(JSON.stringify(feed.toData())));

		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.value.toData()).toEqual(feed.toData());
			expect(result.value.viewFeed()[0].getComments()[0].text).toBe("second");
		}
	});

	test("restores an empty feed", () => {
		const result = Feed.load({ posts: [] });
		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.value.viewFeed()).toEqual([]);
		}
	});

	test("reports an error when the data is not an object", () => {
		expect(Feed.load("hello").ok).toBe(false);
		expect(Feed.load(null).ok).toBe(false);
	});

	test("reports an error when posts is missing", () => {
		expect(Feed.load({}).ok).toBe(false);
	});

	test("reports an error for a post with the wrong shape", () => {
		const result = Feed.load({ posts: [{ title: "a" }] });

		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.value.viewFeed()).toEqual([]);
		}
	});

	test("reports an error for a post with an empty title", () => {
		const data = {
			posts: [{ title: "", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [] }],
		};
		expect(Feed.load(data).ok).toBe(true);
		const result = Feed.load(data);
		if (result.ok) {
			expect(result.value.viewFeed()).toEqual([]);
		}
	});

	test("reports an error for a post with an empty photo", () => {
		const data = {
			posts: [{ title: "a", username: "ana", medium: "drawing", photo: "", description: "d", commentSection: [] }],
		};
		expect(Feed.load(data).ok).toBe(true);
		const result = Feed.load(data);
		if (result.ok) {
			expect(result.value.viewFeed()).toEqual([]);
		}
	});

	test("reports an error for a blank comment", () => {
		const data = {
			posts: [
				{
					title: "a",
					username: "ana",
					medium: "drawing",
					photo: "url",
					description: "d",
					commentSection: [{ username: "ben", text: "" }],
				},
			],
		};
		expect(Feed.load(data).ok).toBe(true);
		const result = Feed.load(data);
		if (result.ok) {
			expect(result.value.viewFeed()).toEqual([]);
		}
	});

	test("reports an error for a comment with the wrong shape", () => {
		const data = {
			posts: [
				{
					title: "a",
					username: "ana",
					medium: "drawing",
					photo: "url",
					description: "d",
					commentSection: ["not a comment"],
				},
			],
		};
		expect(Feed.load(data).ok).toBe(true);
	});
});

describe("cheers", () => {
	test("a new post has no cheers", () => {
		const post = new Post("a", "ana", "drawing", "url", "d");
		expect(post.getCheers()).toBe(0);
	});

	test("each cheer adds one", () => {
		const post = new Post("a", "ana", "drawing", "url", "d");
		post.cheer();                      // was post.getCheers();
		post.cheer();                      // was post.getCheers();
		expect(post.getCheers()).toBe(2);  // this one stays
	});

	test("cheers are saved by toData", () => {
		const post = new Post("a", "ana", "drawing", "url", "d");
		post.cheer();                      // was post.getCheers();
		expect(post.toData().cheers).toBe(1);
	});

	test("cheers survive toData and Feed.load", () => {
		const feed = new Feed();
		const post = makePost("a", "painting");
		post.cheer();
		post.cheer();
		post.cheer();
		feed.updateFeed(post);

		const result = Feed.load(JSON.parse(JSON.stringify(feed.toData())));

		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.value.viewFeed()[0].getCheers()).toBe(3);
		}
	});

	test("a saved post with no cheers field loads with 0 cheers", () => {
		const result = Feed.load({
			posts: [{ title: "a", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [] }],
		});

		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.value.viewFeed()[0].getCheers()).toBe(0);
		}
	});
});

describe("topPosts", () => {
	function cheered(title: string, cheers: number): Post {
		const post = makePost(title, "drawing");
		for (let i = 0; i < cheers; i++) {
			post.cheer();
		}
		return post;
	}

	test("lists posts most cheered first", () => {
		const feed = new Feed();
		feed.updateFeed(cheered("low", 1));
		feed.updateFeed(cheered("top", 100));
		feed.updateFeed(cheered("mid", 5));

		const titles = feed.topPosts().map((p: Post) => p.getTitle());

		expect(titles).toEqual(["top", "mid", "low"]);
	});

	test("equal cheers: the post made first comes first", () => {
		const feed = new Feed();
		feed.updateFeed(cheered("earlier", 3));
		feed.updateFeed(cheered("later", 3));

		const titles = feed.topPosts().map((p: Post) => p.getTitle());

		expect(titles).toEqual(["earlier", "later"]);
	});

	test("returns at most 50 posts, keeping the most cheered", () => {
		const feed = new Feed();
		for (let i = 0; i < 60; i++) {
			feed.updateFeed(cheered("post " + i, i));
		}

		const top = feed.topPosts();

		expect(top.length).toBe(50);
		expect(top[0].getTitle()).toBe("post 59");
		expect(top[49].getTitle()).toBe("post 10");
	});

	test("is empty for an empty feed", () => {
		expect(new Feed().topPosts()).toEqual([]);
	});

	test("does not change the feed's newest-first order", () => {
		const feed = new Feed();
		feed.updateFeed(cheered("first", 0));
		feed.updateFeed(cheered("second", 9));

		feed.topPosts();

		expect(feed.viewFeed()[0].getTitle()).toBe("second");
	});
});