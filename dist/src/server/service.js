"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppService = void 0;
exports.startService = startService;
exports.findPost = findPost;
const result_1 = require("../result");
const forum_1 = require("./model/forum");
const persistence_1 = require("./persistence");
/**
 * The state your handlers work on. Every handler receives this state.
 * Holds the one live feed and the path of the file it is saved to.
 */
class AppService {
    name;
    feed = new forum_1.Feed();
    path;
    /**
     * @param {string} path the JSON file the feed is saved to and loaded from
     * @param {string} name the service name (used by the health check)
     */
    constructor(path, name = "210-project") {
        this.path = path;
        this.name = name;
    }
    /**
     * Load the save file once. A missing file leaves the feed empty.
     *
     * ERROR OUTCOME: error if the file cannot be read, is not JSON, or holds
     * data that would break the Feed invariant. The feed is left unchanged.
     *
     * @returns {Promise<Result<void, string>>} ok, or an error naming the problem
     */
    async load() {
        const read = await (0, persistence_1.readJsonFile)(this.path);
        if (!read.ok) {
            return (0, result_1.err)(read.error);
        }
        if (read.value === undefined) {
            return (0, result_1.ok)(undefined);
        }
        const loaded = forum_1.Feed.load(read.value);
        if (!loaded.ok) {
            return (0, result_1.err)(this.path + ": " + loaded.error);
        }
        this.feed = loaded.value;
        if (JSON.stringify(read.value) !== JSON.stringify(this.feed.toData())) {
            return this.save();
        }
        return (0, result_1.ok)(undefined);
    }
    /**
     * Save the whole feed to the file.
     *
     * @returns {Promise<Result<void, string>>} ok, or an error if the write failed
     */
    async save() {
        return (0, persistence_1.writeJsonFile)(this.path, this.feed.toData());
    }
    /**
     * @returns {Feed} the live feed that handlers read and change
     */
    getFeed() {
        return this.feed;
    }
}
exports.AppService = AppService;
/**
 * Builds the service the server runs with. `start.ts` calls it when the
 * server is started. Loads the saved feed from disk once.
 *
 * @param {string} path the save file (default "data/feed.json")
 * @returns the service handlers will be given
 * @throws if the save file exists but cannot be loaded, so the server never
 *   starts empty and then overwrites a file the user could still repair
 */
async function startService(path = "data/feed.json") {
    const service = new AppService(path);
    const loaded = await service.load();
    if (!loaded.ok) {
        throw new Error(loaded.error);
    }
    return service;
}
/**
 * The post with this id, or undefined when there is none.
 *
 * @param {Post} service the service to search
 * @param {string} id the post id
 * @returns {Post | undefined} the matching entry, or undefined
 */
function findPost(service, id) {
    return service.getFeed().getPost(Number(id));
}
//# sourceMappingURL=service.js.map