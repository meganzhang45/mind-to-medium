"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Page = void 0;
const posts_1 = require("../view/posts");
const dom_1 = require("./dom");
const feedPanel_1 = require("./feedPanel");
const postForm_1 = require("./postForm");
/**
 * The whole page: the share form, the two list views, and the medium filter.
 */
class Page {
    view = "latest";
    requestCount = 0;
    client;
    panel;
    form;
    heading;
    latestButton;
    topButton;
    filterGroup;
    filterSelect;
    /**
     * @param {ApiClient} client the only way the page talks to the backend
     */
    constructor(client) {
        this.client = client;
        this.panel = new feedPanel_1.FeedPanel((0, dom_1.findElement)("feed"), client);
        this.heading = (0, dom_1.findElement)("feed-heading");
        this.latestButton = (0, dom_1.findButton)("show-latest");
        this.topButton = (0, dom_1.findButton)("show-top");
        this.filterGroup = (0, dom_1.findElement)("filter-group");
        this.filterSelect = (0, dom_1.findSelect)("medium-filter");
        this.form = new postForm_1.PostForm(client, () => {
            this.showLatestAfterSharing();
        });
        this.latestButton.addEventListener("click", () => {
            this.view = "latest";
            void this.refresh();
        });
        this.topButton.addEventListener("click", () => {
            this.view = "top";
            void this.refresh();
        });
        this.filterSelect.addEventListener("change", () => {
            void this.refresh();
        });
    }
    /**
     * Loads the first list of posts.
     */
    async start() {
        await this.refresh();
    }
    showLatestAfterSharing() {
        this.view = "latest";
        this.filterSelect.value = "";
        void this.refresh();
    }
    async refresh() {
        this.requestCount = this.requestCount + 1;
        const thisRequest = this.requestCount;
        const medium = this.filterSelect.value;
        this.latestButton.classList.toggle("active", this.view === "latest");
        this.topButton.classList.toggle("active", this.view === "top");
        this.latestButton.setAttribute("aria-pressed", String(this.view === "latest"));
        this.topButton.setAttribute("aria-pressed", String(this.view === "top"));
        this.filterGroup.hidden = this.view === "top";
        this.heading.textContent = (0, posts_1.feedHeading)(this.view, medium);
        this.panel.showMessage("Loading posts...");
        const result = this.view === "top" ? await this.client.topPosts() : await this.client.listPosts(medium);
        if (thisRequest !== this.requestCount) {
            return; // the user already asked for something else
        }
        if (!result.ok) {
            this.panel.showMessage("Could not load posts: " + result.error);
            return;
        }
        this.panel.showPosts(result.value, (0, posts_1.emptyMessage)(this.view, medium));
    }
}
exports.Page = Page;
//# sourceMappingURL=page.js.map