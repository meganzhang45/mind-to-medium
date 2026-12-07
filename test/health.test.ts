import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { dispatch } from "../src/server/framework/router";
import { routes } from "../src/server/routes";
import { AppService } from "../src/server/service";

async function makeService(): Promise<AppService> {
	const dir: string = await mkdtemp(join(tmpdir(), "m2m-"));
	return new AppService(join(dir, "feed.json"), "test");
}

describe("GET /health", () => {
	test("reports the service name", async () => {
		const service: AppService = await makeService();
		const response = await dispatch(routes, service, "GET", "/health", undefined);
		expect(response.status).to.equal(200);
		expect(response.body).to.deep.equal({ ok: true, service: "test" });
	});

	test("an unknown path is a 404 with an error body", async () => {
		const service: AppService = await makeService();
		const response = await dispatch(routes, service, "GET", "/nothing", undefined);
		expect(response.status).to.equal(404);
		expect(response.body).to.have.property("error").that.is.a("string");
	});
});
