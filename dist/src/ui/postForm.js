"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostForm = void 0;
const dom_1 = require("./dom");
/**
 * The "Share a work in progress" form.
 */
class PostForm {
    client;
    onShared;
    form;
    titleInput;
    usernameInput;
    mediumSelect;
    photoInput;
    descriptionInput;
    submitButton;
    errorText;
    statusText;
    /**
     * @param {ApiClient} client used to create the post
     * @param {() => void} onShared called after a post was shared, so the page can refresh
     */
    constructor(client, onShared) {
        this.client = client;
        this.onShared = onShared;
        this.form = (0, dom_1.findForm)("post-form");
        this.titleInput = (0, dom_1.findInput)("post-title");
        this.usernameInput = (0, dom_1.findInput)("post-username");
        this.mediumSelect = (0, dom_1.findSelect)("post-medium");
        this.photoInput = (0, dom_1.findInput)("post-photo");
        this.descriptionInput = (0, dom_1.findTextArea)("post-description");
        this.submitButton = (0, dom_1.findButton)("post-submit");
        this.errorText = (0, dom_1.findElement)("post-error");
        this.statusText = (0, dom_1.findElement)("post-status");
        this.form.addEventListener("submit", (event) => {
            event.preventDefault();
            void this.submit();
        });
    }
    async submit() {
        (0, dom_1.hideText)(this.errorText);
        (0, dom_1.hideText)(this.statusText);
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
            (0, dom_1.showText)(this.errorText, result.error);
            return;
        }
        this.form.reset();
        (0, dom_1.showText)(this.statusText, "Your post was shared. You can see it at the top of the latest posts below.");
        this.onShared();
    }
}
exports.PostForm = PostForm;
//# sourceMappingURL=postForm.js.map