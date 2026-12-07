import type { ApiClient, Post } from "../client/api";
import { element } from "./dom";
import { PostCard } from "./postCard";

/**
 * The list of posts on the page, or a message when there is nothing to list.
 */
export class FeedPanel {
    private readonly container: HTMLElement;
    private readonly client: ApiClient;

    /**
     * @param {HTMLElement} container the element that holds the cards
     * @param {ApiClient} client handed to each card
     */
    public constructor(container: HTMLElement, client: ApiClient) {
        this.container = container;
        this.client = client;
    }

    /**
     * @param {string} text the message to show instead of posts
     */
    public showMessage(text: string): void {
        this.container.replaceChildren(element("p", "message", text));
    }

    /**
     * @param {Post[]} posts the posts to show, in order
     * @param {string} emptyText what to say when there are none
     */
    public showPosts(posts: Post[], emptyText: string): void {
        if (posts.length === 0) {
            this.showMessage(emptyText);
            return;
        }
        this.container.replaceChildren();
        for (const post of posts) {
            this.container.append(new PostCard(post, this.client).getElement());
        }
    }
}