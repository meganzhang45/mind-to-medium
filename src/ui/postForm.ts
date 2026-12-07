import type { ApiClient } from "../client/api";
import { findButton, findForm, findInput, findSelect, findTextArea, findElement, hideText, showText } from "./dom";

/**
 * The "Share a work in progress" form.
 */
export class PostForm {
    private readonly client: ApiClient;
    private readonly onShared: () => void;
    private readonly form: HTMLFormElement;
    private readonly titleInput: HTMLInputElement;
    private readonly usernameInput: HTMLInputElement;
    private readonly mediumSelect: HTMLSelectElement;
    private readonly photoInput: HTMLInputElement;
    private readonly descriptionInput: HTMLTextAreaElement;
    private readonly submitButton: HTMLButtonElement;
    private readonly errorText: HTMLElement;
    private readonly statusText: HTMLElement;

    /**
     * @param {ApiClient} client used to create the post
     * @param {() => void} onShared called after a post was shared, so the page can refresh
     */
    public constructor(client: ApiClient, onShared: () => void) {
        this.client = client;
        this.onShared = onShared;
        this.form = findForm("post-form");
        this.titleInput = findInput("post-title");
        this.usernameInput = findInput("post-username");
        this.mediumSelect = findSelect("post-medium");
        this.photoInput = findInput("post-photo");
        this.descriptionInput = findTextArea("post-description");
        this.submitButton = findButton("post-submit");
        this.errorText = findElement("post-error");
        this.statusText = findElement("post-status");

        this.form.addEventListener("submit", (event: Event) => {
            event.preventDefault();
            void this.submit();
        });
    }

    private async submit(): Promise<void> {
        hideText(this.errorText);
        hideText(this.statusText);
        this.submitButton.disabled = true;
        const result = await this.client.createPost({
            title: this.titleInput.value.trim(),
            username: this.usernameInput.value.trim(),
            medium: this.mediumSelect.value,
            photo: this.photoInput.value.trim(),
            description: this.descriptionInput.value.trim(),
        });
        this.submitButton.disabled = false;
        if (!result.ok) {
            showText(this.errorText, result.error);
            return;
        }
        this.form.reset();
        showText(this.statusText, "Your post was shared. You can see it at the top of the latest posts below.");
        this.onShared();
    }
}