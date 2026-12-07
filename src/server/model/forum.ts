import { err, ok, type Result } from "../../result";

export type Comment = {
    username: string;
    text: string;
};

export type Medium = "painting" | "drawing" | "sculpture";

// Plain-data shapes for the save file
export type CommentData = { username: string; text: string };
export type PostData = {
    title: string;
    username: string;
    medium: Medium;
    photo: string;
    description: string;
    commentSection: CommentData[];
    cheers: number;
};
export type FeedData = { posts: PostData[] };

/**
 * Checks if a given medium is valid.
 * 
 * @param medium the given medium
 * @returns {boolean} true if the medium is one of "painting", "drawing", or "sculpture"
 */
function isMedium(medium: unknown): medium is Medium {
    return medium === "painting" || medium === "drawing" || medium === "sculpture";
}

/**
 * Checks if a given value is a record (i.e., an object with string keys).
 *
 * @param value the given value
 * @returns {boolean} true if the value is a record
 */
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

/**
 * A post of a piece of art in progress.
 *
 * INVARIANT:
 * - title and photo are non-empty
 * - medium is one of "painting", "drawing", or "sculpture"
 * - username is non-empty; an empty username becomes "Anonymous"
 * - every comment has a non-empty text and a non-empty username
 * - comments are ordered newest first
 */
export class Post {
    private title: string;
    private username: string;
    private medium: Medium;
    private photo: string;
    private description: string;
    private commentSection: Comment[];
    private cheers: number;

    /**
     * Create a new post with an empty comment section.
     *
     * ERROR OUTCOME: throws if the medium is not allowed, or if the title or photo is empty.
     *
     * @param {string} title of the artwork
     * @param {string} username alias of the poster; empty becomes "Anonymous"
     * @param {Medium} medium medium of the artwork
     * @param {string} photo photo URL of the artwork
     * @param {string} description context for the artwork
     * @throws {Error} if the medium is not allowed, or if the title or photo is empty
     */
    public constructor(title: string, username: string, medium: Medium, photo: string, description: string) {
        if (!isMedium(medium)) {
            throw new Error("Medium must be one of: painting, drawing, or sculpture.");
        }
        if (title.length === 0 || photo.length === 0) {
            throw new Error("Ensure you have filled in the title, medium, and photo fields.");
        }
        this.title = title;
        this.username = username.length > 0 ? username : "Anonymous";
        this.medium = medium;
        this.photo = photo;
        this.description = description;
        this.commentSection = [];
        this.cheers = 0;
    }

    /**
     * @returns {string} the title of the artwork
     */
    public getTitle(): string {
        return this.title;
    }

    /**
     * @returns {string} the username of the poster
     */
    public getUsername(): string {
        return this.username;
    }

    /**
     * @returns {Medium} the medium of the artwork
     */
    public getMedium(): Medium {
        return this.medium;
    }

    /**
     * @returns {string} the photo URL of the artwork
     */
    public getPhoto(): string {
        return this.photo;
    }

    /**
     * @returns {string} the description of the artwork
     */
    public getDescription(): string {
        return this.description;
    }

    /**
     * @returns {Comment[]} a copy of the comments, newest first
     */
    public getComments(): Comment[] {
        return this.commentSection.slice();
    }

    /**
     * @returns {number} the number of cheers this post has received
     */
    public getCheers(): number {
        return this.cheers;
    }

    /**
     * Add a comment to this post, as the newest comment.
     *
     * @param {string} username alias of the commenter; empty becomes "Anonymous"
     * @param {string} comment the comment text
     * @throws {Error} if the comment text is empty
     */
    public addComment(username: string, comment: string): void {
        if (comment.length === 0) {
            throw new Error("Comment must not be blank.");
        }
        const name: string = username.length > 0 ? username : "Anonymous";
        this.commentSection.unshift({ username: name, text: comment });
    }

    /**
     * Give this post one more cheer.
     */
    public cheer(): void {
        this.cheers = this.cheers + 1;
    }

    /**
     * @returns {PostData} plain data for saving (no class instances)
     */
    public toData(): PostData {
        return {
            title: this.title,
            username: this.username,
            medium: this.medium,
            photo: this.photo,
            description: this.description,
            commentSection: this.commentSection.map((c: Comment) => ({ username: c.username, text: c.text })),
            cheers: this.cheers,
        };
    }

    /**
     * Default id is 0 until the post is added to a feed, which gives it a unique id.
     */
    private id: number = 0;

    /**
     * @returns {number} the id the feed gave this post (0 until it is added to a feed)
     */
    public getId(): number {
        return this.id;
    }

    /**
     * Give this post its id.
     * - PRECONDITION: called only by Feed.updateFeed.
     *
     * @param {number} id the id to assign to this post
     */
    public assignId(id: number): void {
        this.id = id;
    }
}

/**
 * The website's public feed with a collection of posts.
 *
 * INVARIANT:
 * - every post in posts satisfies the Post invariant
 * - posts are ordered newest first
 */
export class Feed {
    private posts: Post[] = [];

    /**
     * Empties the feed (for testing).
     */
    public resetFeed(): void {
        this.posts = [];
    }

    /**
     * @returns {Post[]} a copy of every post, newest first
     */
    public viewFeed(): Post[] {
        return this.posts.slice();
    }

    /**
     * Add a post to the feed as the newest post.
     *
     * PRECONDITION: post was created with the Post constructor
     *
     * @param {Post} post the new post
     */
    private nextId: number = 1;

    public updateFeed(post: Post): void {
        post.assignId(this.nextId);
        this.nextId = this.nextId + 1;
        this.posts.unshift(post);
    }

    /**
     * @param {number} id a post id
     * @returns {Post | undefined} the post with that id, or undefined if none
     */
    public getPost(id: number): Post | undefined {
        return this.posts.find((post: Post) => post.getId() === id);
    }

    /**
     * Derived operation: all posts in one medium, newest first.
     *
     * ERROR OUTCOME: error if the medium is not allowed.
     *
     * @param {Medium} medium medium to filter by
     * @returns {Result<Post[], string>} the matching posts, or an error
     */
    public filterFeed(medium: Medium): Result<Post[], string> {
        if (!isMedium(medium)) {
            return err("Medium must be one of: painting, drawing, or sculpture.");
        }
        return ok(this.posts.filter((post: Post) => post.getMedium() === medium));
    }

    /**
     * @returns {FeedData} plain data for saving
     */
    public toData(): FeedData {
        return { posts: this.posts.map((post: Post) => post.toData()) };
    }

    /**
     * Rebuild a feed from saved data.
     *
     * ERROR OUTCOME: error if data is not a feed-shaped object, or any saved
     * post or comment would break the Post invariant (empty title or photo,
     * unknown medium, blank comment).
     *
     * @param {unknown} data the parsed, unchecked contents of the save file
     * @returns {Result<Feed, string>} a feed that satisfies the Feed invariant, or an error
     *
     */
    public static load(data: unknown): Result<Feed, string> {
        if (!isRecord(data) || !Array.isArray(data.posts)) {
            return err("save file must contain a posts array");
        }
        const feed: Feed = new Feed();
        const saved: unknown[] = data.posts;
        for (let i = saved.length - 1; i >= 0; i--) {
            const result: Result<Post, string> = loadPost(saved[i]);
            if (result.ok) {
                feed.updateFeed(result.value);
            }
        }
        return ok(feed);
    }

    public topPosts(): Post[] {
        const sortedPosts: Post[] = this.posts.toSorted((a: Post, b: Post) => {
            if (b.getCheers() !== a.getCheers()) {
                return b.getCheers() - a.getCheers();   // more cheers first
            }
            return a.getId() - b.getId();               // tie: lower id (posted earlier) first
        });
        return sortedPosts.slice(0, 50);
    }
}


function loadPost(data: unknown): Result<Post, string> {
    if (
        !isRecord(data) ||
        typeof data.title !== "string" ||
        typeof data.username !== "string" ||
        typeof data.medium !== "string" ||
        typeof data.photo !== "string" ||
        typeof data.description !== "string" ||
        !Array.isArray(data.commentSection)
    ) {
        return err("a saved post has the wrong shape");
    }
    if (!isMedium(data.medium)) {
        return err("Medium must be one of: painting, drawing, or sculpture.");
    }

    // a post saved without a cheers field has 0 cheers
    let cheers = 0;
    if (typeof data.cheers === "number" && data.cheers > 0) {
        cheers = Math.floor(data.cheers);
    }

    try {
        const post: Post = new Post(data.title, data.username, data.medium as Medium, data.photo, data.description);
        const comments: unknown[] = data.commentSection;
        for (let i = comments.length - 1; i >= 0; i--) {
            const c: unknown = comments[i];
            if (isRecord(c) && typeof c.username === "string" && typeof c.text === "string") {
                post.addComment(c.username, c.text);
            }
        }
        for (let i = 0; i < cheers; i++) {
            post.cheer();
        }
        return ok(post);
    } catch (error) {
        return err(error instanceof Error ? error.message : String(error));
    }
}