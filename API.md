# MindToMedium API

All request and response bodies are JSON. Every error response has the body `{ error: string }`, so a client can tell a refused request (`4xx`) from a server failure (`5xx`).

A **Post** is `{ id: number, title: string, username: string, medium: "painting" | "drawing" | "sculpture", photo: string, description: string, comments: Comment[], cheers: number }`.
A **Comment** is `{ username: string, text: string }`.

Ids are assigned by the server, starting at 1, and stay the same after a restart. An empty or missing username becomes `"Anonymous"`. A new post has no comments and `0` cheers. Posts and comments are listed newest first, except in `GET /posts/top`. Every change is saved to disk before the response is sent and is restored when the server restarts.

Any request whose method and path match no endpoint below gets `404` `{ error: "no route matches <METHOD> <path>" }`.

### GET /health

Reports that the service is running.

* Parameters: none.
* Success: `200` with `{ ok: true, service: string }`.
* Errors: none.

### GET /posts

Returns the posts in the feed, newest first, optionally only those in one medium.

* Parameters: `medium` (query, optional), one of `painting`, `drawing`, or `sculpture`. Leave it out to get every post.
* Success: `200` with `Post[]`, newest first. The list is `[]` when there are no posts, or none in the requested medium.
* Errors:
    * `400` `{ error: "Medium must be one of: painting, drawing, or sculpture." }` when `medium` is given but is not one of the three allowed values.

### GET /posts/top

Returns the 50 most cheered posts, most cheered first.

* Parameters: none.
* Success: `200` with `Post[]`, at most 50, in descending order of `cheers`. Posts with the same number of cheers are ordered by who was posted first. The list is `[]` when there are no posts.
* Errors: none.

### POST /posts

Creates a post and adds it to the top of the feed.

* Parameters: body `{ title: string, medium: string, photo: string, username?: string, description?: string }`. `title` and `photo` must be non-empty and `medium` must be `painting`, `drawing`, or `sculpture`. A missing `username` becomes `"Anonymous"` and a missing `description` becomes `""`.
* Success: `201` with the new `Post`, with an empty `comments` list and `0` cheers.
* Errors:
    * `400` `{ error: "body must be a JSON object with title, medium, and photo" }` when the body is missing or is not a JSON object.
    * `400` `{ error: "<field> must be a string" }` when `title`, `medium`, or `photo` is missing or not a string, or when `username` or `description` is present but not a string. `<field>` names the first field that is wrong.
    * `400` `{ error: "Ensure you have filled in the title, medium, and photo fields." }` when `title` or `photo` is empty. No post is added.
    * `400` `{ error: "Medium must be one of: painting, drawing, or sculpture." }` when `medium` is not an allowed value. No post is added.
    * `500` `{ error: "could not write <file>: <reason>" }` when the post was accepted but the feed could not be saved.

### POST /posts/:id/comments

Adds a comment to the top of one post's comments.

* Parameters: `id` (path), the post's id; body `{ text: string, username?: string }`. `text` must be non-empty. A missing `username` becomes `"Anonymous"`.
* Success: `201` with the updated `Post`, whose `comments` start with the new comment.
* Errors:
    * `404` `{ error: "no post with id '<id>'" }` when no post has that id, or `id` is not a whole number. This is checked before the body.
    * `400` `{ error: "body must be a JSON object with text" }` when the body is missing or is not a JSON object.
    * `400` `{ error: "text must be a string" }` when `text` is missing or not a string.
    * `400` `{ error: "username must be a string" }` when `username` is present but not a string.
    * `400` `{ error: "Comment must not be blank." }` when `text` is empty. No comment is added.
    * `500` `{ error: "could not write <file>: <reason>" }` when the comment was accepted but the feed could not be saved.

### POST /posts/:id/cheers

Gives a post one more cheer.

* Parameters: `id` (path), the post's id. There is no body.
* Success: `200` with the updated `Post`, whose `cheers` is one higher than before.
* Errors:
    * `404` `{ error: "no post with id '<id>'" }` when no post has that id, or `id` is not a whole number. No cheer is recorded.
    * `500` `{ error: "could not write <file>: <reason>" }` when the cheer was accepted but the feed could not be saved.