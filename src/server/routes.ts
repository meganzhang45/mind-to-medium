import type { Route } from "./framework/router";
import type { AppService } from "./service";
import { cheerPost, createComment, createPost, getHealth, getPosts, getTopPosts } from "./handlers";

export const routes: Route<AppService>[] = [
	{ method: "GET", pattern: "/health", handler: getHealth },
	{ method: "GET", pattern: "/posts", handler: getPosts },
	{ method: "GET", pattern: "/posts/top", handler: getTopPosts },
	{ method: "POST", pattern: "/posts", handler: createPost },
	{ method: "POST", pattern: "/posts/:id/comments", handler: createComment },
	{ method: "POST", pattern: "/posts/:id/cheers", handler: cheerPost },
];