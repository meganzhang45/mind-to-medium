import type { Result } from "../result";

export type NewPost = {
    title: string;
    username: string;
    medium: string;
    photo: string;
    description: string;
};

export type NewComment = {
    username: string;
    text: string;
};

/**
 * @param {unknown} body the request body, nothing about it is assumed
 * @returns {Record<string, unknown> | undefined} the body as an object, or undefined if it is not one
 */
function fieldsOf(body: unknown): Record<string, unknown> | undefined {
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
        return undefined;
    }
    return body as Record<string, unknown>;
}

/**
 * @param {unknown} value the field's value
 * @param {string} name the field's name, used only in the error message
 * @returns {Result<string, string>} the string, or "<name> must be a string"
 */
function stringField(value: unknown, name: string): Result<string, string> {
    if (typeof value !== "string") {
        return { ok: false, error: name + " must be a string" };
    }
    return { ok: true, value: value };
}

/**
 * @param {unknown} value the field's value, which may be missing
 * @param {string} name the field's name, used only in the error message
 * @returns {Result<string, string>} the string, "" if the field is missing, or "<name> must be a string"
 */
function optionalStringField(value: unknown, name: string): Result<string, string> {
    if (value === undefined) {
        return { ok: true, value: "" };
    }
    return stringField(value, name);
}

/**
 * Checks the body of POST /posts. Checks shape only: the model decides whether
 * the title, photo, and medium are acceptable.
 *
 * @param {unknown} body the request body
 * @returns {Result<NewPost, string>} the fields, or an error naming the first problem
 */
export function parseNewPost(body: unknown): Result<NewPost, string> {
    const fields = fieldsOf(body);
    if (fields === undefined) {
        return { ok: false, error: "body must be a JSON object with title, medium, and photo" };
    }
    const title = stringField(fields.title, "title");
    if (!title.ok) {
        return { ok: false, error: title.error };
    }
    const medium = stringField(fields.medium, "medium");
    if (!medium.ok) {
        return { ok: false, error: medium.error };
    }
    const photo = stringField(fields.photo, "photo");
    if (!photo.ok) {
        return { ok: false, error: photo.error };
    }
    const username = optionalStringField(fields.username, "username");
    if (!username.ok) {
        return { ok: false, error: username.error };
    }
    const description = optionalStringField(fields.description, "description");
    if (!description.ok) {
        return { ok: false, error: description.error };
    }
    return {
        ok: true,
        value: {
            title: title.value,
            username: username.value,
            medium: medium.value,
            photo: photo.value,
            description: description.value,
        },
    };
}

/**
 * Checks the body of POST /posts/:id/comments. Checks shape only: the model
 * decides whether the text is blank.
 *
 * @param {unknown} body the request body
 * @returns {Result<NewComment, string>} the fields, or an error naming the first problem
 */
export function parseNewComment(body: unknown): Result<NewComment, string> {
    const fields = fieldsOf(body);
    if (fields === undefined) {
        return { ok: false, error: "body must be a JSON object with text" };
    }
    const text = stringField(fields.text, "text");
    if (!text.ok) {
        return { ok: false, error: text.error };
    }
    const username = optionalStringField(fields.username, "username");
    if (!username.ok) {
        return { ok: false, error: username.error };
    }
    return { ok: true, value: { username: username.value, text: text.value } };
}