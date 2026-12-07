"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHealth = getHealth;
exports.getPosts = getPosts;
exports.createPost = createPost;
exports.createComment = createComment;
exports.cheerPost = cheerPost;
exports.getTopPosts = getTopPosts;
const router_1 = require("./framework/router");
const forum_1 = require("./model/forum");
const service_1 = require("./service");
const validate_1 = require("./validate");
function getHealth(_request, service) {
    return (0, router_1.respond)(200, { ok: true, service: service.name });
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
        cheers: data.cheers
    };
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
 * POST /posts (Story 2).
 *
 * @param request
 * @param service
 * @returns
 */
async function createPost(request, service) {
    const parsed = (0, validate_1.parseNewPost)(request.body);
    if (!parsed.ok) {
        return (0, router_1.fail)(400, parsed.error);
    }
    const input = parsed.value;
    let post;
    try {
        post = new forum_1.Post(input.title, input.username, input.medium, input.photo, input.description);
    }
    catch (error) {
        if (error instanceof Error) {
            return (0, router_1.fail)(400, error.message);
        }
        return (0, router_1.fail)(400, "invalid request");
    }
    service.getFeed().updateFeed(post);
    const saved = await service.save();
    if (!saved.ok) {
        return (0, router_1.fail)(500, saved.error);
    }
    return (0, router_1.respond)(201, postBody(post));
}
/**
 * POST /posts/:id/comments (Story 4): adds a comment to a post and saves the feed
 * after the model accepts it.
 *
 * @param {HttpRequest} request params.id is the post id; the body is the new comment as JSON
 * @param {AppService} service the service that holds the live feed and saves it
 * @returns {Promise<HttpResponse>} 201 with the updated post; 400 if the body is the
 *   wrong shape or the comment is blank; 404 if no post has that id; 500 if the save fails
 */
async function createComment(request, service) {
    const post = (0, service_1.findPost)(service, request.params.id);
    if (post === undefined) {
        return unknownPost(request.params.id);
    }
    const parsed = (0, validate_1.parseNewComment)(request.body);
    if (!parsed.ok) {
        return (0, router_1.fail)(400, parsed.error);
    }
    try {
        post.addComment(parsed.value.username, parsed.value.text);
    }
    catch (error) {
        if (error instanceof Error) {
            return (0, router_1.fail)(400, error.message);
        }
        return (0, router_1.fail)(400, "invalid request");
    }
    const saved = await service.save();
    if (!saved.ok) {
        return (0, router_1.fail)(500, saved.error);
    }
    return (0, router_1.respond)(201, postBody(post));
}
/**
 * POST /posts/:id/cheers (Story 7): gives a post one more cheer and saves the feed.
 *
 * @param {HttpRequest} request params.id is the post id; there is no body
 * @param {AppService} service the service that holds the live feed and saves it
 * @returns {Promise<HttpResponse>} 200 with the updated post; 404 if no post has that id;
 *   500 if the save fails
 */
async function cheerPost(request, service) {
    const post = (0, service_1.findPost)(service, request.params.id);
    if (post === undefined) {
        return unknownPost(request.params.id);
    }
    post.cheer();
    const saved = await service.save();
    if (!saved.ok) {
        return (0, router_1.fail)(500, saved.error);
    }
    return (0, router_1.respond)(200, postBody(post));
}
/**
 * GET /posts/top (Story 8): the 50 most cheered posts, most cheered first.
 *
 * @param {HttpRequest} _request unused
 * @param {AppService} service the service that holds the live feed
 * @returns {HttpResponse} 200 with up to 50 posts
 */
function getTopPosts(_request, service) {
    const top = service.getFeed().topPosts();
    return (0, router_1.respond)(200, top.map((post) => postBody(post)));
}
/**
 * @param {string} id the requested id
 * @returns {HttpResponse} 404 with "no post with id '<id>'"
 */
function unknownPost(id) {
    return (0, router_1.fail)(404, "no post with id '" + id + "'");
}
//# sourceMappingURL=handlers.js.map