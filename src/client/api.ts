import { err, ok, type Result } from "../result";

export type Comment = { username: string; text: string };

export type Post = {
    id: number;
    title: string;
    username: string;
    medium: string;
    photo: string;
    description: string;
    comments: Comment[];
    cheers: number;
};

export type NewPost = { title: string; username: string; medium: string; photo: string; description: string };
export type NewComment = { username: string; text: string };

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value one comment from a server reply, not yet checked
 * @returns {Comment | undefined} the comment, or undefined if it has the wrong shape
 */
function parseComment(value: unknown): Comment | undefined {
    if (!isRecord(value) || typeof value.username !== "string" || typeof value.text !== "string") {
        return undefined;
    }
    return { username: value.username, text: value.text };
}

/**
 * @param {unknown} value one post from a server reply, not yet checked
 * @returns {Post | undefined} the post, or undefined if it has the wrong shape
 */
function parsePost(value: unknown): Post | undefined {
    if (
        !isRecord(value) ||
        typeof value.id !== "number" ||
        typeof value.title !== "string" ||
        typeof value.username !== "string" ||
        typeof value.medium !== "string" ||
        typeof value.photo !== "string" ||
        typeof value.description !== "string" ||
        typeof value.cheers !== "number" ||
        !Array.isArray(value.comments)
    ) {
        return undefined;
    }
    const rawComments: unknown[] = value.comments;
    const comments: Comment[] = [];
    for (const raw of rawComments) {
        const comment: Comment | undefined = parseComment(raw);
        if (comment === undefined) {
            return undefined;
        }
        comments.push(comment);
    }
    return {
        id: value.id,
        title: value.title,
        username: value.username,
        medium: value.medium,
        photo: value.photo,
        description: value.description,
        comments: comments,
        cheers: value.cheers,
    };
}

/**
 * @param {unknown} value a list of posts from a server reply, not yet checked
 * @returns {Post[] | undefined} the posts, or undefined if the reply is not a list of posts
 */
function parsePosts(value: unknown): Post[] | undefined {
    if (!Array.isArray(value)) {
        return undefined;
    }
    const raws: unknown[] = value;
    const posts: Post[] = [];
    for (const raw of raws) {
        const post: Post | undefined = parsePost(raw);
        if (post === undefined) {
            return undefined;
        }
        posts.push(post);
    }
    return posts;
}

/**
 * @param {unknown} body the body of a failed reply
 * @param {number} status the HTTP status code
 * @returns {string} the server's error message, or a general one if there is none
 */
function errorMessage(body: unknown, status: number): string {
    if (isRecord(body) && typeof body.error === "string") {
        return body.error;
    }
    return "The server could not complete the request (status " + status + ").";
}

/**
 * Sends one request and returns the parsed JSON body of a successful reply.
 *
 * @param {string} method the HTTP method
 * @param {string} url a relative URL, such as "posts"
 * @param {unknown} body what to send as JSON, or undefined to send nothing
 * @returns {Promise<Result<unknown, string>>} the body, or an error message for the user
 */
async function request(method: string, url: string, body: unknown): Promise<Result<unknown, string>> {
    const init: RequestInit = { method: method };
    if (body !== undefined) {
        init.headers = { "Content-Type": "application/json" };
        init.body = JSON.stringify(body);
    }
    let response: Response;
    try {
        response = await fetch(url, init);
    } catch {
        return err("Could not reach the server. Check your connection and try again.");
    }
    let json: unknown;
    try {
        json = await response.json();
    } catch {
        json = undefined;
    }
    if (!response.ok) {
        return err(errorMessage(json, response.status));
    }
    if (json === undefined) {
        return err("The server sent a reply that could not be read.");
    }
    return ok(json);
}

/**
 * The only code that talks to the backend: one method per endpoint.
 * Every method returns the server's own error message when a request fails,
 * and checks the shape of a successful reply before returning it.
 */
export class ApiClient {
    /**
     * GET /posts, optionally only one medium (Stories 1 and 3).
     *
     * @param {string} medium the medium to show, or "" for every post
     * @returns {Promise<Result<Post[], string>>} the posts, newest first, or an error message
     */
    public async listPosts(medium: string = ""): Promise<Result<Post[], string>> {
        const url: string = medium === "" ? "posts" : "posts?medium=" + encodeURIComponent(medium);
        return this.getPosts(url);
    }

    /**
     * GET /posts/top (Story 8).
     *
     * @returns {Promise<Result<Post[], string>>} up to 50 posts, most cheered first, or an error message
     */
    public async topPosts(): Promise<Result<Post[], string>> {
        return this.getPosts("posts/top");
    }

    /**
     * POST /posts (Story 2).
     *
     * @param {NewPost} input the fields of the new post
     * @returns {Promise<Result<Post, string>>} the new post, or an error message
     */
    public async createPost(input: NewPost): Promise<Result<Post, string>> {
        return this.sendForPost("posts", input);
    }

    /**
     * POST /posts/:id/comments (Story 4).
     *
     * @param {number} id the post to comment on
     * @param {NewComment} input the comment
     * @returns {Promise<Result<Post, string>>} the updated post, or an error message
     */
    public async addComment(id: number, input: NewComment): Promise<Result<Post, string>> {
        return this.sendForPost("posts/" + id + "/comments", input);
    }

    /**
     * POST /posts/:id/cheers (Story 7).
     *
     * @param {number} id the post to cheer
     * @returns {Promise<Result<Post, string>>} the updated post, or an error message
     */
    public async cheerPost(id: number): Promise<Result<Post, string>> {
        return this.sendForPost("posts/" + id + "/cheers", undefined);
    }

    private async getPosts(url: string): Promise<Result<Post[], string>> {
        const reply: Result<unknown, string> = await request("GET", url, undefined);
        if (!reply.ok) {
            return err(reply.error);
        }
        const posts: Post[] | undefined = parsePosts(reply.value);
        if (posts === undefined) {
            return err("The server sent posts that could not be understood.");
        }
        return ok(posts);
    }

    private async sendForPost(url: string, body: unknown): Promise<Result<Post, string>> {
        const reply: Result<unknown, string> = await request("POST", url, body);
        if (!reply.ok) {
            return err(reply.error);
        }
        const post: Post | undefined = parsePost(reply.value);
        if (post === undefined) {
            return err("The server sent a post that could not be understood.");
        }
        return ok(post);
    }
}