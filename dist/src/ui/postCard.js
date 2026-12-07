"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostCard = void 0;
const posts_1 = require("../view/posts");
const dom_1 = require("./dom");
/**
 * One post on the page: its photo, details, cheer button and comments.
 * It updates only itself when the user cheers or comments.
 */
class PostCard {
    client;
    root;
    cheerCount;
    cheerButton;
    commentTitle;
    commentList;
    errorText;
    nameInput;
    textInput;
    commentButton;
    post;
    /**
     * @param {Post} post the post to show
     * @param {ApiClient} client used for cheering and commenting
     */
    constructor(post, client) {
        this.post = post;
        this.client = client;
        this.root = (0, dom_1.element)("article", "post");
        const image = document.createElement("img");
        image.className = "photo";
        image.src = post.photo;
        image.alt = "Work in progress: " + post.title;
        image.addEventListener("error", () => {
            image.replaceWith((0, dom_1.element)("p", "photo-missing", "This photo could not be loaded."));
        });
        const details = (0, dom_1.element)("div", "post-details");
        details.append((0, dom_1.element)("h3", "post-title", post.title));
        const meta = (0, dom_1.element)("p", "post-meta");
        meta.append((0, dom_1.element)("span", "badge", (0, posts_1.mediumLabel)(post.medium)), " ", (0, posts_1.byline)(post.username));
        details.append(meta);
        if (post.description !== "") {
            details.append((0, dom_1.element)("p", "post-description", post.description));
        }
        const cheerRow = (0, dom_1.element)("div", "cheer-row");
        this.cheerButton = document.createElement("button");
        this.cheerButton.type = "button";
        this.cheerButton.className = "cheer-button";
        this.cheerButton.textContent = "Cheer this post";
        this.cheerCount = (0, dom_1.element)("span", "cheer-count");
        cheerRow.append(this.cheerButton, this.cheerCount);
        this.commentTitle = (0, dom_1.element)("h4", "comments-title");
        this.commentList = (0, dom_1.element)("ul", "comments");
        const form = document.createElement("form");
        form.className = "comment-form";
        this.nameInput = document.createElement("input");
        this.nameInput.type = "text";
        this.nameInput.placeholder = "Your name (optional)";
        this.nameInput.setAttribute("aria-label", "Your name (optional)");
        this.textInput = document.createElement("input");
        this.textInput.type = "text";
        this.textInput.placeholder = "Write a suggestion or some encouragement";
        this.textInput.setAttribute("aria-label", "Your comment");
        this.commentButton = document.createElement("button");
        this.commentButton.type = "submit";
        this.commentButton.textContent = "Add comment";
        form.append(this.nameInput, this.textInput, this.commentButton);
        this.errorText = (0, dom_1.element)("p", "error");
        this.errorText.setAttribute("role", "alert");
        this.errorText.hidden = true;
        this.root.append(image, details, cheerRow, this.commentTitle, this.commentList, form, this.errorText);
        this.cheerButton.addEventListener("click", () => {
            void this.cheer();
        });
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            void this.comment();
        });
        this.show(post);
    }
    /**
     * @returns {HTMLElement} the element to put on the page
     */
    getElement() {
        return this.root;
    }
    show(post) {
        this.post = post;
        this.cheerCount.textContent = (0, posts_1.cheerText)(post.cheers);
        this.commentTitle.textContent = (0, posts_1.commentsHeading)(post.comments.length);
        this.commentList.replaceChildren();
        for (const comment of post.comments) {
            const item = (0, dom_1.element)("li", "comment");
            item.append((0, dom_1.element)("span", "comment-author", comment.username), (0, dom_1.element)("span", "comment-text", comment.text));
            this.commentList.append(item);
        }
    }
    async cheer() {
        (0, dom_1.hideText)(this.errorText);
        this.cheerButton.disabled = true;
        const result = await this.client.cheerPost(this.post.id);
        this.cheerButton.disabled = false;
        if (!result.ok) {
            (0, dom_1.showText)(this.errorText, result.error);
            return;
        }
        this.show(result.value);
    }
    async comment() {
        (0, dom_1.hideText)(this.errorText);
        this.commentButton.disabled = true;
        const result = await this.client.addComment(this.post.id, {
            username: this.nameInput.value.trim(),
            text: this.textInput.value.trim(),
        });
        this.commentButton.disabled = false;
        if (!result.ok) {
            (0, dom_1.showText)(this.errorText, result.error);
            return;
        }
        this.textInput.value = "";
        this.show(result.value);
    }
}
exports.PostCard = PostCard;
//# sourceMappingURL=postCard.js.map