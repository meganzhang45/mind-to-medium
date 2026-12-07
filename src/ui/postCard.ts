import type { ApiClient, Post } from "../client/api";
import { byline, cheerText, commentsHeading, mediumLabel } from "../view/posts";
import { element, hideText, showText } from "./dom";

/**
 * One post on the page: its photo, details, cheer button and comments.
 * It updates only itself when the user cheers or comments.
 */
export class PostCard {
    private readonly client: ApiClient;
    private readonly root: HTMLElement;
    private readonly cheerCount: HTMLElement;
    private readonly cheerButton: HTMLButtonElement;
    private readonly commentTitle: HTMLElement;
    private readonly commentList: HTMLElement;
    private readonly errorText: HTMLElement;
    private readonly nameInput: HTMLInputElement;
    private readonly textInput: HTMLInputElement;
    private readonly commentButton: HTMLButtonElement;
    private post: Post;

    /**
     * @param {Post} post the post to show
     * @param {ApiClient} client used for cheering and commenting
     */
    public constructor(post: Post, client: ApiClient) {
        this.post = post;
        this.client = client;
        this.root = element("article", "post");

        const image: HTMLImageElement = document.createElement("img");
        image.className = "photo";
        image.src = post.photo;
        image.alt = "Work in progress: " + post.title;
        image.addEventListener("error", () => {
            image.replaceWith(element("p", "photo-missing", "This photo could not be loaded."));
        });

        const details: HTMLElement = element("div", "post-details");
        details.append(element("h3", "post-title", post.title));
        const meta: HTMLElement = element("p", "post-meta");
        meta.append(element("span", "badge", mediumLabel(post.medium)), " ", byline(post.username));
        details.append(meta);
        if (post.description !== "") {
            details.append(element("p", "post-description", post.description));
        }

        const cheerRow: HTMLElement = element("div", "cheer-row");
        this.cheerButton = document.createElement("button");
        this.cheerButton.type = "button";
        this.cheerButton.className = "cheer-button";
        this.cheerButton.textContent = "Cheer this post";
        this.cheerCount = element("span", "cheer-count");
        cheerRow.append(this.cheerButton, this.cheerCount);

        this.commentTitle = element("h4", "comments-title");
        this.commentList = element("ul", "comments");

        const form: HTMLFormElement = document.createElement("form");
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

        this.errorText = element("p", "error");
        this.errorText.setAttribute("role", "alert");
        this.errorText.hidden = true;

        this.root.append(image, details, cheerRow, this.commentTitle, this.commentList, form, this.errorText);

        this.cheerButton.addEventListener("click", () => {
            void this.cheer();
        });
        form.addEventListener("submit", (event: Event) => {
            event.preventDefault();
            void this.comment();
        });

        this.show(post);
    }

    /**
     * @returns {HTMLElement} the element to put on the page
     */
    public getElement(): HTMLElement {
        return this.root;
    }

    private show(post: Post): void {
        this.post = post;
        this.cheerCount.textContent = cheerText(post.cheers);
        this.commentTitle.textContent = commentsHeading(post.comments.length);
        this.commentList.replaceChildren();
        for (const comment of post.comments) {
            const item: HTMLElement = element("li", "comment");
            item.append(element("span", "comment-author", comment.username), element("span", "comment-text", comment.text));
            this.commentList.append(item);
        }
    }

    private async cheer(): Promise<void> {
        hideText(this.errorText);
        this.cheerButton.disabled = true;
        const result = await this.client.cheerPost(this.post.id);
        this.cheerButton.disabled = false;
        if (!result.ok) {
            showText(this.errorText, result.error);
            return;
        }
        this.show(result.value);
    }

    private async comment(): Promise<void> {
        hideText(this.errorText);
        this.commentButton.disabled = true;
        const result = await this.client.addComment(this.post.id, {
            username: this.nameInput.value.trim(),
            text: this.textInput.value.trim(),
        });
        this.commentButton.disabled = false;
        if (!result.ok) {
            showText(this.errorText, result.error);
            return;
        }
        this.textInput.value = "";
        this.show(result.value);
    }
}