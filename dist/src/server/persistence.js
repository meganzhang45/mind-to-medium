"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readJsonFile = readJsonFile;
exports.writeJsonFile = writeJsonFile;
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const result_1 = require("../result");
/**
 * Reads and parses a JSON file. A file that does not exist is ok with
 * `undefined`; a file that cannot be read or is not JSON is an error.
 * What the parsed value means is for the caller to check.
 *
 * @param {string} path the file to read
 * @returns {Promise<Result<unknown, string>>} ok with the parsed value, ok with
 *   `undefined` when there is no file at `path`, or an error naming the file
 *   and what went wrong
 */
async function readJsonFile(path) {
    let text;
    try {
        text = await (0, promises_1.readFile)(path, "utf8");
    }
    catch (error) {
        if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") {
            return (0, result_1.ok)(undefined);
        }
        return (0, result_1.err)("could not read " + path + ": " + String(error));
    }
    try {
        return (0, result_1.ok)(JSON.parse(text));
    }
    catch {
        return (0, result_1.err)(path + " is not valid JSON");
    }
}
/**
 * Writes `value` to `path` as JSON, creating the directory if needed.
 *
 * @param {string} path the file to write
 * @param {unknown} value the value to save; it must survive `JSON.stringify`
 * @returns {Promise<Result<void, string>>} ok once the file is written, or an
 *   error naming the file and what went wrong
 */
async function writeJsonFile(path, value) {
    try {
        await (0, promises_1.mkdir)((0, node_path_1.dirname)(path), { recursive: true });
        await (0, promises_1.writeFile)(path, JSON.stringify(value, null, 2), "utf8");
        return (0, result_1.ok)(undefined);
    }
    catch (error) {
        return (0, result_1.err)("could not write " + path + ": " + String(error));
    }
}
//# sourceMappingURL=persistence.js.map