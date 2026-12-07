"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHealth = getHealth;
exports.getPosts = getPosts;
exports.createPost = createPost;
exports.createComment = createComment;
const router_1 = require("./framework/router");
const forum_1 = require("./model/forum");
function getHealth(_request, service) {
    return (0, router_1.respond)(200, { ok: true, service: service.name });
}
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isOptionalString(value) {
    return value === undefined || typeof value === "string";
}
function stringOrEmpty(value) {
    return typeof value === "string" ? value : "";
}
/** The JSON shape a client sees for one post.
 *
 * @param {Post} post the post to convert to JSON
 * @returns {Record<string, unknown>} the JSON shape of the post
*/
function postBody(post) {
    const data = post.toData();
    return {
        id: post.getId(),
        title: data.title,
        username: data.username,
        medium: data.medium,
        photo: data.photo,
        description: data.description,
        comments: data.commentSection,
    };
}
function messageOf(error) {
    return error instanceof Error ? error.message : String(error);
}
/**
 * GET /posts and GET /posts?medium=painting (Stories 1 and 3).
 *
 * @param {HttpRequest} request the request with an optional query parameter for medium
 * @param {AppService} service the service that holds the live feed
 * @returns {HttpResponse} 200 with the posts, or 400 with an error message
 */
function getPosts(request, service) {
    const feed = service.getFeed();
    const medium = request.query.medium;
    if (medium === undefined) {
        return (0, router_1.respond)(200, feed.viewFeed().map((post) => postBody(post)));
    }
    const result = feed.filterFeed(medium);
    if (!result.ok) {
        return (0, router_1.fail)(400, result.error);
    }
    return (0, router_1.respond)(200, result.value.map((post) => postBody(post)));
}
/**
 * POST /posts (Story 2): Saves the feed after the model accepts the post.
 *
 * @param {HttpRequest} request the request with a JSON body for the new post
 * @param {AppService} service the service that holds the live feed and saves it
 * @returns {Promise<HttpResponse>} 201 with the new post, or 400/500 with an error message
 */
async function createPost(request, service) {
    const body = request.body;
    if (!isRecord(body) || typeof body.title !== "string" || typeof body.medium !== "string"
        || typeof body.photo !== "string" || !isOptionalString(body.username)
        || !isOptionalString(body.description)) {
        return (0, router_1.fail)(400, "body must be { title: string, medium: string, photo: string, username?: string, description?: string }");
    }
    let post;
    try {
        post = new forum_1.Post(body.title, stringOrEmpty(body.username), body.medium, body.photo, stringOrEmpty(body.description));
    }
    catch (error) {
        return (0, router_1.fail)(400, messageOf(error));
    }
    service.getFeed().updateFeed(post);
    const saved = await service.save();
    if (!saved.ok) {
        return (0, router_1.fail)(500, saved.error);
    }
    return (0, router_1.respond)(201, postBody(post));
}
/**
 * POST /posts/:id/comments (Story 4). Saves the feed after the model accepts the comment.
 *
 * @param {HttpRequest} request the request with a JSON body for the new comment
 * @param {AppService} service the service that holds the live feed and saves it
 * @returns {Promise<HttpResponse>} 201 with the post, or 400/404/500 with an error message
 */
async function createComment(request, service) {
    const idText = request.params.id;
    const id = Number(idText);
    const post = Number.isInteger(id) ? service.getFeed().getPost(id) : undefined;
    if (post === undefined) {
        return (0, router_1.fail)(404, "no post with id '" + idText + "'");
    }
    const body = request.body;
    if (!isRecord(body) || typeof body.text !== "string" || !isOptionalString(body.username)) {
        return (0, router_1.fail)(400, "body must be { text: string, username?: string }");
    }
    try {
        post.addComment(stringOrEmpty(body.username), body.text);
    }
    catch (error) {
        return (0, router_1.fail)(400, messageOf(error));
    }
    const saved = await service.save();
    if (!saved.ok) {
        return (0, router_1.fail)(500, saved.error);
    }
    return (0, router_1.respond)(201, postBody(post));
}
//# sourceMappingURL=handlers.js.map