"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FeedPanel = void 0;
const dom_1 = require("./dom");
const postCard_1 = require("./postCard");
/**
 * The list of posts on the page, or a message when there is nothing to list.
 */
class FeedPanel {
    container;
    client;
    /**
     * @param {HTMLElement} container the element that holds the cards
     * @param {ApiClient} client handed to each card
     */
    constructor(container, client) {
        this.container = container;
        this.client = client;
    }
    /**
     * @param {string} text the message to show instead of posts
     */
    showMessage(text) {
        this.container.replaceChildren((0, dom_1.element)("p", "message", text));
    }
    /**
     * @param {Post[]} posts the posts to show, in order
     * @param {string} emptyText what to say when there are none
     */
    showPosts(posts, emptyText) {
        if (posts.length === 0) {
            this.showMessage(emptyText);
            return;
        }
        this.container.replaceChildren();
        for (const post of posts) {
            this.container.append(new postCard_1.PostCard(post, this.client).getElement());
        }
    }
}
exports.FeedPanel = FeedPanel;
//# sourceMappingURL=feedPanel.js.map