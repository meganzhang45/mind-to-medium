import type { ApiClient } from "../client/api";
import { emptyMessage, feedHeading, type FeedView } from "../view/posts";
import { findButton, findElement, findSelect } from "./dom";
import { FeedPanel } from "./feedPanel";
import { PostForm } from "./postForm";

/**
 * The whole page: the share form, the two list views, and the medium filter.
 */
export class Page {
    private view: FeedView = "latest";
    private requestCount: number = 0;
    private readonly client: ApiClient;
    private readonly panel: FeedPanel;
    private readonly form: PostForm;
    private readonly heading: HTMLElement;
    private readonly latestButton: HTMLButtonElement;
    private readonly topButton: HTMLButtonElement;
    private readonly filterGroup: HTMLElement;
    private readonly filterSelect: HTMLSelectElement;

    /**
     * @param {ApiClient} client the only way the page talks to the backend
     */
    public constructor(client: ApiClient) {
        this.client = client;
        this.panel = new FeedPanel(findElement("feed"), client);
        this.heading = findElement("feed-heading");
        this.latestButton = findButton("show-latest");
        this.topButton = findButton("show-top");
        this.filterGroup = findElement("filter-group");
        this.filterSelect = findSelect("medium-filter");
        this.form = new PostForm(client, () => {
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
    public async start(): Promise<void> {
        await this.refresh();
    }

    private showLatestAfterSharing(): void {
        this.view = "latest";
        this.filterSelect.value = "";
        void this.refresh();
    }

    private async refresh(): Promise<void> {
        this.requestCount = this.requestCount + 1;
        const thisRequest: number = this.requestCount;
        const medium: string = this.filterSelect.value;

        this.latestButton.classList.toggle("active", this.view === "latest");
        this.topButton.classList.toggle("active", this.view === "top");
        this.latestButton.setAttribute("aria-pressed", String(this.view === "latest"));
        this.topButton.setAttribute("aria-pressed", String(this.view === "top"));
        this.filterGroup.hidden = this.view === "top";
        this.heading.textContent = feedHeading(this.view, medium);
        this.panel.showMessage("Loading posts...");

        const result = this.view === "top" ? await this.client.topPosts() : await this.client.listPosts(medium);
        if (thisRequest !== this.requestCount) {
            return; // the user already asked for something else
        }
        if (!result.ok) {
            this.panel.showMessage("Could not load posts: " + result.error);
            return;
        }
        this.panel.showPosts(result.value, emptyMessage(this.view, medium));
    }
}