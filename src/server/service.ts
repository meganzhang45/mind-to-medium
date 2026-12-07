import { err, ok, type Result } from "../result";
import { Feed, Post } from "./model/forum";
import { readJsonFile, writeJsonFile } from "./persistence";

/**
 * The state your handlers work on. Every handler receives this state.
 * Holds the one live feed and the path of the file it is saved to.
 */
export class AppService {
	public readonly name: string;
	private feed: Feed = new Feed();
	private readonly path: string;

	/**
	 * @param {string} path the JSON file the feed is saved to and loaded from
	 * @param {string} name the service name (used by the health check)
	 */
	public constructor(path: string, name: string = "210-project") {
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
	public async load(): Promise<Result<void, string>> {
		const read: Result<unknown, string> = await readJsonFile(this.path);
		if (!read.ok) {
			return err(read.error);
		}
		if (read.value === undefined) {
			return ok(undefined);
		}
		const loaded: Result<Feed, string> = Feed.load(read.value);
		if (!loaded.ok) {
			return err(this.path + ": " + loaded.error);
		}
		this.feed = loaded.value;
		if (JSON.stringify(read.value) !== JSON.stringify(this.feed.toData())) {
			return this.save();
		}
		return ok(undefined);
	}

	/**
	 * Save the whole feed to the file.
	 *
	 * @returns {Promise<Result<void, string>>} ok, or an error if the write failed
	 */
	public async save(): Promise<Result<void, string>> {
		return writeJsonFile(this.path, this.feed.toData());
	}

	/**
	 * @returns {Feed} the live feed that handlers read and change
	 */
	public getFeed(): Feed {
		return this.feed;
	}
}

/**
 * Builds the service the server runs with. `start.ts` calls it when the
 * server is started. Loads the saved feed from disk once.
 *
 * @param {string} path the save file (default "data/feed.json")
 * @returns the service handlers will be given
 * @throws if the save file exists but cannot be loaded, so the server never
 *   starts empty and then overwrites a file the user could still repair
 */
export async function startService(path: string = "data/feed.json"): Promise<AppService> {
	const service: AppService = new AppService(path);
	const loaded: Result<void, string> = await service.load();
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
export function findPost(service: AppService, id: string): Post | undefined {
	return service.getFeed().getPost(Number(id));
}

