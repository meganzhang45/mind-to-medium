"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const promises_1 = require("node:fs/promises");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const vitest_1 = require("vitest");
const router_1 = require("../src/server/framework/router");
const routes_1 = require("../src/server/routes");
const service_1 = require("../src/server/service");
async function makeService() {
    const dir = await (0, promises_1.mkdtemp)((0, node_path_1.join)((0, node_os_1.tmpdir)(), "m2m-"));
    return new service_1.AppService((0, node_path_1.join)(dir, "feed.json"), "test");
}
(0, vitest_1.describe)("GET /health", () => {
    (0, vitest_1.test)("reports the service name", async () => {
        const service = await makeService();
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/health", undefined);
        (0, vitest_1.expect)(response.status).to.equal(200);
        (0, vitest_1.expect)(response.body).to.deep.equal({ ok: true, service: "test" });
    });
    (0, vitest_1.test)("an unknown path is a 404 with an error body", async () => {
        const service = await makeService();
        const response = await (0, router_1.dispatch)(routes_1.routes, service, "GET", "/nothing", undefined);
        (0, vitest_1.expect)(response.status).to.equal(404);
        (0, vitest_1.expect)(response.body).to.have.property("error").that.is.a("string");
    });
});
//# sourceMappingURL=health.test.js.map