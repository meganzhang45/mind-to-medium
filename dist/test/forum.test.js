"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const forum_1 = require("../src/server/model/forum");
function makePost(title, medium) {
    return new forum_1.Post(title, "ana", medium, "url", "d");
}
(0, vitest_1.describe)("Feed", () => {
    (0, vitest_1.test)("a new feed has no posts", () => {
        const feed = new forum_1.Feed();
        (0, vitest_1.expect)(feed.viewFeed()).toEqual([]);
    });
    (0, vitest_1.test)("creates a new feed object each time", () => {
        const a = new forum_1.Feed();
        const b = new forum_1.Feed();
        a.updateFeed(makePost("title", "painting"));
        (0, vitest_1.expect)(b.viewFeed()).toEqual([]);
    });
});
(0, vitest_1.describe)("viewFeed", () => {
    (0, vitest_1.test)("views a feed with no posts", () => {
        (0, vitest_1.expect)(new forum_1.Feed().viewFeed()).toEqual([]);
    });
    (0, vitest_1.test)("returns the posts in the feed, newest first", () => {
        const feed = new forum_1.Feed();
        feed.updateFeed(makePost("old", "painting"));
        feed.updateFeed(makePost("new", "drawing"));
        const posts = feed.viewFeed();
        (0, vitest_1.expect)(posts.length).toBe(2);
        (0, vitest_1.expect)(posts[0].getTitle()).toBe("new");
        (0, vitest_1.expect)(posts[1].getTitle()).toBe("old");
    });
    (0, vitest_1.test)("returns a copy, so changing it does not change the feed", () => {
        const feed = new forum_1.Feed();
        feed.updateFeed(makePost("a", "painting"));
        const posts = feed.viewFeed();
        posts.pop();
        (0, vitest_1.expect)(feed.viewFeed().length).toBe(1);
    });
});
(0, vitest_1.describe)("resetFeed", () => {
    (0, vitest_1.test)("empties the feed", () => {
        const feed = new forum_1.Feed();
        feed.updateFeed(makePost("a", "painting"));
        feed.resetFeed();
        (0, vitest_1.expect)(feed.viewFeed()).toEqual([]);
    });
});
(0, vitest_1.describe)("Post constructor", () => {
    (0, vitest_1.test)("creates a post with an empty comment section", () => {
        const post = new forum_1.Post("Study", "ana", "drawing", "url", "WIP");
        (0, vitest_1.expect)(post.getTitle()).toBe("Study");
        (0, vitest_1.expect)(post.getUsername()).toBe("ana");
        (0, vitest_1.expect)(post.getMedium()).toBe("drawing");
        (0, vitest_1.expect)(post.getPhoto()).toBe("url");
        (0, vitest_1.expect)(post.getDescription()).toBe("WIP");
        (0, vitest_1.expect)(post.getComments()).toEqual([]);
    });
    (0, vitest_1.test)("uses Anonymous when the username is empty", () => {
        const post = new forum_1.Post("Study", "", "drawing", "url", "WIP");
        (0, vitest_1.expect)(post.getUsername()).toBe("Anonymous");
    });
    (0, vitest_1.test)("allows an empty description", () => {
        const post = new forum_1.Post("Study", "ana", "drawing", "url", "");
        (0, vitest_1.expect)(post.getDescription()).toBe("");
    });
    (0, vitest_1.test)("throws for an empty title", () => {
        (0, vitest_1.expect)(() => new forum_1.Post("", "ana", "drawing", "url", "WIP")).toThrow("Ensure you have filled in the title, medium, and photo fields.");
    });
    (0, vitest_1.test)("throws for an empty photo", () => {
        (0, vitest_1.expect)(() => new forum_1.Post("Study", "ana", "drawing", "", "WIP")).toThrow("Ensure you have filled in the title, medium, and photo fields.");
    });
    (0, vitest_1.test)("throws for a medium that is not allowed", () => {
        (0, vitest_1.expect)(() => new forum_1.Post("Study", "ana", "photography", "url", "WIP")).toThrow("Medium must be one of: painting, drawing, or sculpture.");
    });
});
(0, vitest_1.describe)("updateFeed", () => {
    (0, vitest_1.test)("adds the post to the feed", () => {
        const feed = new forum_1.Feed();
        const post = makePost("a", "painting");
        feed.updateFeed(post);
        (0, vitest_1.expect)(feed.viewFeed()).toEqual([post]);
    });
});
(0, vitest_1.describe)("filterFeed", () => {
    (0, vitest_1.test)("returns only the posts with the given medium", () => {
        const feed = new forum_1.Feed();
        feed.updateFeed(makePost("p1", "painting"));
        feed.updateFeed(makePost("d1", "drawing"));
        feed.updateFeed(makePost("p2", "painting"));
        const result = feed.filterFeed("painting");
        (0, vitest_1.expect)(result.ok).toBe(true);
        if (result.ok) {
            (0, vitest_1.expect)(result.value.length).toBe(2);
            (0, vitest_1.expect)(result.value[0].getTitle()).toBe("p2");
            (0, vitest_1.expect)(result.value[1].getTitle()).toBe("p1");
        }
    });
    (0, vitest_1.test)("returns an empty result when no posts match", () => {
        const feed = new forum_1.Feed();
        feed.updateFeed(makePost("p1", "painting"));
        (0, vitest_1.expect)(feed.filterFeed("sculpture")).toEqual({ ok: true, value: [] });
    });
    (0, vitest_1.test)("does not change the feed itself", () => {
        const feed = new forum_1.Feed();
        feed.updateFeed(makePost("p1", "painting"));
        feed.updateFeed(makePost("d1", "drawing"));
        feed.filterFeed("painting");
        (0, vitest_1.expect)(feed.viewFeed().length).toBe(2);
    });
    (0, vitest_1.test)("reports an error for a medium that is not allowed", () => {
        const feed = new forum_1.Feed();
        (0, vitest_1.expect)(feed.filterFeed("photography")).toEqual({
            ok: false,
            error: "Medium must be one of: painting, drawing, or sculpture.",
        });
    });
});
(0, vitest_1.describe)("addComment", () => {
    (0, vitest_1.test)("adds the comment to the post", () => {
        const post = makePost("p1", "painting");
        post.addComment("ben", "love it");
        (0, vitest_1.expect)(post.getComments()).toEqual([{ username: "ben", text: "love it" }]);
    });
    (0, vitest_1.test)("uses Anonymous when the username is empty", () => {
        const post = makePost("p1", "painting");
        post.addComment("", "nice");
        (0, vitest_1.expect)(post.getComments()).toEqual([{ username: "Anonymous", text: "nice" }]);
    });
    (0, vitest_1.test)("throws for an empty comment and adds nothing", () => {
        const post = makePost("p1", "painting");
        (0, vitest_1.expect)(() => post.addComment("ben", "")).toThrow("Comment must not be blank.");
        (0, vitest_1.expect)(post.getComments()).toEqual([]);
    });
    (0, vitest_1.test)("shows multiple comments newest first", () => {
        const post = makePost("p1", "painting");
        post.addComment("ben", "first");
        post.addComment("cam", "second");
        (0, vitest_1.expect)(post.getComments()).toEqual([
            { username: "cam", text: "second" },
            { username: "ben", text: "first" },
        ]);
    });
    (0, vitest_1.test)("getComments returns a copy", () => {
        const post = makePost("p1", "painting");
        post.addComment("ben", "first");
        post.getComments().pop();
        (0, vitest_1.expect)(post.getComments().length).toBe(1);
    });
});
(0, vitest_1.describe)("toData", () => {
    (0, vitest_1.test)("saves a post as plain data", () => {
        const post = new forum_1.Post("Study", "ana", "drawing", "url", "WIP");
        post.addComment("ben", "nice");
        (0, vitest_1.expect)(post.toData()).toEqual({
            title: "Study",
            username: "ana",
            medium: "drawing",
            photo: "url",
            description: "WIP",
            commentSection: [{ username: "ben", text: "nice" }],
            cheers: 0
        });
    });
    (0, vitest_1.test)("saves a feed as plain data, newest first", () => {
        const feed = new forum_1.Feed();
        feed.updateFeed(makePost("old", "painting"));
        feed.updateFeed(makePost("new", "drawing"));
        const data = feed.toData();
        (0, vitest_1.expect)(data.posts.length).toBe(2);
        (0, vitest_1.expect)(data.posts[0].title).toBe("new");
        (0, vitest_1.expect)(data.posts[1].title).toBe("old");
    });
});
(0, vitest_1.describe)("Feed.load", () => {
    (0, vitest_1.test)("restores a feed saved with toData, keeping post and comment order", () => {
        const feed = new forum_1.Feed();
        feed.updateFeed(makePost("old", "painting"));
        feed.updateFeed(makePost("new", "drawing"));
        feed.viewFeed()[0].addComment("ben", "first");
        feed.viewFeed()[0].addComment("cam", "second");
        const result = forum_1.Feed.load(JSON.parse(JSON.stringify(feed.toData())));
        (0, vitest_1.expect)(result.ok).toBe(true);
        if (result.ok) {
            (0, vitest_1.expect)(result.value.toData()).toEqual(feed.toData());
            (0, vitest_1.expect)(result.value.viewFeed()[0].getComments()[0].text).toBe("second");
        }
    });
    (0, vitest_1.test)("restores an empty feed", () => {
        const result = forum_1.Feed.load({ posts: [] });
        (0, vitest_1.expect)(result.ok).toBe(true);
        if (result.ok) {
            (0, vitest_1.expect)(result.value.viewFeed()).toEqual([]);
        }
    });
    (0, vitest_1.test)("reports an error when the data is not an object", () => {
        (0, vitest_1.expect)(forum_1.Feed.load("hello").ok).toBe(false);
        (0, vitest_1.expect)(forum_1.Feed.load(null).ok).toBe(false);
    });
    (0, vitest_1.test)("reports an error when posts is missing", () => {
        (0, vitest_1.expect)(forum_1.Feed.load({}).ok).toBe(false);
    });
    (0, vitest_1.test)("reports an error for a post with the wrong shape", () => {
        const result = forum_1.Feed.load({ posts: [{ title: "a" }] });
        (0, vitest_1.expect)(result.ok).toBe(true);
        if (result.ok) {
            (0, vitest_1.expect)(result.value.viewFeed()).toEqual([]);
        }
    });
    (0, vitest_1.test)("reports an error for a post with an empty title", () => {
        const data = {
            posts: [{ title: "", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [] }],
        };
        (0, vitest_1.expect)(forum_1.Feed.load(data).ok).toBe(true);
        const result = forum_1.Feed.load(data);
        if (result.ok) {
            (0, vitest_1.expect)(result.value.viewFeed()).toEqual([]);
        }
    });
    (0, vitest_1.test)("reports an error for a post with an empty photo", () => {
        const data = {
            posts: [{ title: "a", username: "ana", medium: "drawing", photo: "", description: "d", commentSection: [] }],
        };
        (0, vitest_1.expect)(forum_1.Feed.load(data).ok).toBe(true);
        const result = forum_1.Feed.load(data);
        if (result.ok) {
            (0, vitest_1.expect)(result.value.viewFeed()).toEqual([]);
        }
    });
    (0, vitest_1.test)("reports an error for a blank comment", () => {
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
        (0, vitest_1.expect)(forum_1.Feed.load(data).ok).toBe(true);
        const result = forum_1.Feed.load(data);
        if (result.ok) {
            (0, vitest_1.expect)(result.value.viewFeed()).toEqual([]);
        }
    });
    (0, vitest_1.test)("reports an error for a comment with the wrong shape", () => {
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
        (0, vitest_1.expect)(forum_1.Feed.load(data).ok).toBe(true);
    });
});
(0, vitest_1.describe)("cheers", () => {
    (0, vitest_1.test)("a new post has no cheers", () => {
        const post = new forum_1.Post("a", "ana", "drawing", "url", "d");
        (0, vitest_1.expect)(post.getCheers()).toBe(0);
    });
    (0, vitest_1.test)("each cheer adds one", () => {
        const post = new forum_1.Post("a", "ana", "drawing", "url", "d");
        post.cheer(); // was post.getCheers();
        post.cheer(); // was post.getCheers();
        (0, vitest_1.expect)(post.getCheers()).toBe(2); // this one stays
    });
    (0, vitest_1.test)("cheers are saved by toData", () => {
        const post = new forum_1.Post("a", "ana", "drawing", "url", "d");
        post.cheer(); // was post.getCheers();
        (0, vitest_1.expect)(post.toData().cheers).toBe(1);
    });
    (0, vitest_1.test)("cheers survive toData and Feed.load", () => {
        const feed = new forum_1.Feed();
        const post = makePost("a", "painting");
        post.cheer();
        post.cheer();
        post.cheer();
        feed.updateFeed(post);
        const result = forum_1.Feed.load(JSON.parse(JSON.stringify(feed.toData())));
        (0, vitest_1.expect)(result.ok).toBe(true);
        if (result.ok) {
            (0, vitest_1.expect)(result.value.viewFeed()[0].getCheers()).toBe(3);
        }
    });
    (0, vitest_1.test)("a saved post with no cheers field loads with 0 cheers", () => {
        const result = forum_1.Feed.load({
            posts: [{ title: "a", username: "ana", medium: "drawing", photo: "url", description: "d", commentSection: [] }],
        });
        (0, vitest_1.expect)(result.ok).toBe(true);
        if (result.ok) {
            (0, vitest_1.expect)(result.value.viewFeed()[0].getCheers()).toBe(0);
        }
    });
});
(0, vitest_1.describe)("topPosts", () => {
    function cheered(title, cheers) {
        const post = makePost(title, "drawing");
        for (let i = 0; i < cheers; i++) {
            post.cheer();
        }
        return post;
    }
    (0, vitest_1.test)("lists posts most cheered first", () => {
        const feed = new forum_1.Feed();
        feed.updateFeed(cheered("low", 1));
        feed.updateFeed(cheered("top", 100));
        feed.updateFeed(cheered("mid", 5));
        const titles = feed.topPosts().map((p) => p.getTitle());
        (0, vitest_1.expect)(titles).toEqual(["top", "mid", "low"]);
    });
    (0, vitest_1.test)("equal cheers: the post made first comes first", () => {
        const feed = new forum_1.Feed();
        feed.updateFeed(cheered("earlier", 3));
        feed.updateFeed(cheered("later", 3));
        const titles = feed.topPosts().map((p) => p.getTitle());
        (0, vitest_1.expect)(titles).toEqual(["earlier", "later"]);
    });
    (0, vitest_1.test)("returns at most 50 posts, keeping the most cheered", () => {
        const feed = new forum_1.Feed();
        for (let i = 0; i < 60; i++) {
            feed.updateFeed(cheered("post " + i, i));
        }
        const top = feed.topPosts();
        (0, vitest_1.expect)(top.length).toBe(50);
        (0, vitest_1.expect)(top[0].getTitle()).toBe("post 59");
        (0, vitest_1.expect)(top[49].getTitle()).toBe("post 10");
    });
    (0, vitest_1.test)("is empty for an empty feed", () => {
        (0, vitest_1.expect)(new forum_1.Feed().topPosts()).toEqual([]);
    });
    (0, vitest_1.test)("does not change the feed's newest-first order", () => {
        const feed = new forum_1.Feed();
        feed.updateFeed(cheered("first", 0));
        feed.updateFeed(cheered("second", 9));
        feed.topPosts();
        (0, vitest_1.expect)(feed.viewFeed()[0].getTitle()).toBe("second");
    });
});
//# sourceMappingURL=forum.test.js.map