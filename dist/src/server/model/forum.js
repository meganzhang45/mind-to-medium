"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Feed = exports.Post = void 0;
const result_1 = require("../../result");
function isMedium(value) {
    return value === "painting" || value === "drawing" || value === "sculpture";
}
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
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
class Post {
    title;
    username;
    medium;
    photo;
    description;
    commentSection;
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
    constructor(title, username, medium, photo, description) {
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
    }
    /**
     * @returns {string} the title of the artwork
     */
    getTitle() {
        return this.title;
    }
    /**
     * @returns {string} the username of the poster
     */
    getUsername() {
        return this.username;
    }
    /**
     * @returns {Medium} the medium of the artwork
     */
    getMedium() {
        return this.medium;
    }
    /**
     * @returns {string} the photo URL of the artwork
     */
    getPhoto() {
        return this.photo;
    }
    /**
     * @returns {string} the description of the artwork
     */
    getDescription() {
        return this.description;
    }
    /**
     * @returns {Comment[]} a copy of the comments, newest first
     */
    getComments() {
        return this.commentSection.slice();
    }
    /**
     * Add a comment to this post, as the newest comment.
     *
     * @param {string} username alias of the commenter; empty becomes "Anonymous"
     * @param {string} comment the comment text
     * @throws {Error} if the comment text is empty
     */
    addComment(username, comment) {
        if (comment.length === 0) {
            throw new Error("Comment must not be blank.");
        }
        const name = username.length > 0 ? username : "Anonymous";
        this.commentSection.unshift({ username: name, text: comment });
    }
    /**
     * @returns {PostData} plain data for saving (no class instances)
     */
    toData() {
        return {
            title: this.title,
            username: this.username,
            medium: this.medium,
            photo: this.photo,
            description: this.description,
            commentSection: this.commentSection.map((c) => ({ username: c.username, text: c.text })),
        };
    }
    /**
     * Default id is 0 until the post is added to a feed, which gives it a unique id.
     */
    id = 0;
    /**
     * @returns {number} the id the feed gave this post (0 until it is added to a feed)
     */
    getId() {
        return this.id;
    }
    /**
     * Give this post its id.
     * - PRECONDITION: called only by Feed.updateFeed.
     *
     * @param {number} id the id to assign to this post
     */
    assignId(id) {
        this.id = id;
    }
}
exports.Post = Post;
/**
 * Rebuild one post from saved data through the Post constructor and addComment,
 * so the Post invariant is checked.
 *
 * @param {unknown} data one unchecked entry from the save file
 * @returns {Result<Post, string>} the post, or an error saying what is wrong
 */
function loadPost(data) {
    if (!isRecord(data) || typeof data.title !== "string" || typeof data.username !== "string"
        || typeof data.medium !== "string" || typeof data.photo !== "string"
        || typeof data.description !== "string" || !Array.isArray(data.commentSection)) {
        return (0, result_1.err)("a saved post has the wrong shape");
    }
    if (!isMedium(data.medium)) {
        return (0, result_1.err)("Medium must be one of: painting, drawing, or sculpture.");
    }
    try {
        const post = new Post(data.title, data.username, data.medium, data.photo, data.description);
        const comments = data.commentSection;
        for (let i = comments.length - 1; i >= 0; i--) {
            const c = comments[i];
            if (isRecord(c) && typeof c.username === "string" && typeof c.text === "string") {
                post.addComment(c.username, c.text);
            }
        }
        return (0, result_1.ok)(post);
    }
    catch (error) {
        return (0, result_1.err)(error instanceof Error ? error.message : String(error));
    }
}
/**
 * The website's public feed with a collection of posts.
 *
 * INVARIANT:
 * - every post in posts satisfies the Post invariant
 * - posts are ordered newest first
 */
class Feed {
    posts = [];
    /**
     * Empties the feed (for testing).
     */
    resetFeed() {
        this.posts = [];
    }
    /**
     * @returns {Post[]} a copy of every post, newest first
     */
    viewFeed() {
        return this.posts.slice();
    }
    /**
     * Add a post to the feed as the newest post.
     *
     * PRECONDITION: post was created with the Post constructor
     *
     * @param {Post} post the new post
     */
    nextId = 1;
    updateFeed(post) {
        post.assignId(this.nextId);
        this.nextId = this.nextId + 1;
        this.posts.unshift(post);
    }
    /**
     * @param {number} id a post id
     * @returns {Post | undefined} the post with that id, or undefined if none
     */
    getPost(id) {
        return this.posts.find((post) => post.getId() === id);
    }
    /**
     * Derived operation: all posts in one medium, newest first.
     *
     * ERROR OUTCOME: error if the medium is not allowed.
     *
     * @param {Medium} medium medium to filter by
     * @returns {Result<Post[], string>} the matching posts, or an error
     */
    filterFeed(medium) {
        if (!isMedium(medium)) {
            return (0, result_1.err)("Medium must be one of: painting, drawing, or sculpture.");
        }
        return (0, result_1.ok)(this.posts.filter((post) => post.getMedium() === medium));
    }
    /**
     * @returns {FeedData} plain data for saving
     */
    toData() {
        return { posts: this.posts.map((p) => p.toData()) };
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
    static load(data) {
        if (!isRecord(data) || !Array.isArray(data.posts)) {
            return (0, result_1.err)("save file must contain a posts array");
        }
        const feed = new Feed();
        const saved = data.posts;
        for (let i = saved.length - 1; i >= 0; i--) {
            const result = loadPost(saved[i]);
            if (result.ok) {
                feed.updateFeed(result.value);
            }
        }
        return (0, result_1.ok)(feed);
    }
}
exports.Feed = Feed;
//# sourceMappingURL=forum.js.map