import { fail, respond, type HttpRequest, type HttpResponse } from "./framework/router";
import { Post, type Medium, type PostData } from "./model/forum";
import { findPost, type AppService } from "./service";
import { parseNewPost, parseNewComment } from "./validate";


export function getHealth(_request: HttpRequest, service: AppService): HttpResponse {
	return respond(200, { ok: true, service: service.name });
}

/** The JSON shape a client sees for one post. 
 * 
 * @param {Post} post the post to convert to JSON
 * @returns {Record<string, unknown>} the JSON shape of the post
*/
function postBody(post: Post): Record<string, unknown> {
	const data: PostData = post.toData();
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
export function getPosts(request: HttpRequest, service: AppService): HttpResponse {
	const feed = service.getFeed();
	const medium: string | undefined = request.query.medium;
	if (medium === undefined) {
		return respond(200, feed.viewFeed().map((post: Post) => postBody(post)));
	}
	const result = feed.filterFeed(medium as Medium);
	if (!result.ok) {
		return fail(400, result.error);
	}
	return respond(200, result.value.map((post: Post) => postBody(post)));
}

/**
 * POST /posts (Story 2).
 * 
 * @param request 
 * @param service 
 * @returns 
 */
export async function createPost(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const parsed = parseNewPost(request.body);
	if (!parsed.ok) {
		return fail(400, parsed.error);
	}
	const input = parsed.value;
	let post: Post;
	try {
		post = new Post(input.title, input.username, input.medium as Medium, input.photo, input.description);
	} catch (error) {
		if (error instanceof Error) {
			return fail(400, error.message);
		}
		return fail(400, "invalid request");
	}
	service.getFeed().updateFeed(post);
	const saved = await service.save();
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(201, postBody(post));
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
export async function createComment(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const post = findPost(service, request.params.id);
	if (post === undefined) {
		return unknownPost(request.params.id);
	}
	const parsed = parseNewComment(request.body);
	if (!parsed.ok) {
		return fail(400, parsed.error);
	}
	try {
		post.addComment(parsed.value.username, parsed.value.text);
	} catch (error) {
		if (error instanceof Error) {
			return fail(400, error.message);
		}
		return fail(400, "invalid request");
	}
	const saved = await service.save();
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(201, postBody(post));
}

/**
 * POST /posts/:id/cheers (Story 7): gives a post one more cheer and saves the feed.
 *
 * @param {HttpRequest} request params.id is the post id; there is no body
 * @param {AppService} service the service that holds the live feed and saves it
 * @returns {Promise<HttpResponse>} 200 with the updated post; 404 if no post has that id;
 *   500 if the save fails
 */
export async function cheerPost(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const post = findPost(service, request.params.id);
	if (post === undefined) {
		return unknownPost(request.params.id);
	}
	post.cheer();
	const saved = await service.save();
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(200, postBody(post));
}


/**
 * GET /posts/top (Story 8): the 50 most cheered posts, most cheered first.
 *
 * @param {HttpRequest} _request unused
 * @param {AppService} service the service that holds the live feed
 * @returns {HttpResponse} 200 with up to 50 posts
 */
export function getTopPosts(_request: HttpRequest, service: AppService): HttpResponse {
	const top: Post[] = service.getFeed().topPosts();
	return respond(200, top.map((post: Post) => postBody(post)));
}



/**
 * @param {string} id the requested id
 * @returns {HttpResponse} 404 with "no post with id '<id>'"
 */
function unknownPost(id: string): HttpResponse {
	return fail(404, "no post with id '" + id + "'");
}
