"use strict";
(() => {
  // src/result.ts
  function ok(value) {
    return { ok: true, value };
  }
  function err(error) {
    return { ok: false, error };
  }

  // src/client/api.ts
  function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
  function parseComment(value) {
    if (!isRecord(value) || typeof value.username !== "string" || typeof value.text !== "string") {
      return void 0;
    }
    return { username: value.username, text: value.text };
  }
  function parsePost(value) {
    if (!isRecord(value) || typeof value.id !== "number" || typeof value.title !== "string" || typeof value.username !== "string" || typeof value.medium !== "string" || typeof value.photo !== "string" || typeof value.description !== "string" || typeof value.cheers !== "number" || !Array.isArray(value.comments)) {
      return void 0;
    }
    const rawComments = value.comments;
    const comments = [];
    for (const raw of rawComments) {
      const comment = parseComment(raw);
      if (comment === void 0) {
        return void 0;
      }
      comments.push(comment);
    }
    return {
      id: value.id,
      title: value.title,
      username: value.username,
      medium: value.medium,
      photo: value.photo,
      description: value.description,
      comments,
      cheers: value.cheers
    };
  }
  function parsePosts(value) {
    if (!Array.isArray(value)) {
      return void 0;
    }
    const raws = value;
    const posts = [];
    for (const raw of raws) {
      const post = parsePost(raw);
      if (post === void 0) {
        return void 0;
      }
      posts.push(post);
    }
    return posts;
  }
  function errorMessage(body, status) {
    if (isRecord(body) && typeof body.error === "string") {
      return body.error;
    }
    return "The server could not complete the request (status " + status + ").";
  }
  async function request(method, url, body) {
    const init = { method };
    if (body !== void 0) {
      init.headers = { "Content-Type": "application/json" };
      init.body = JSON.stringify(body);
    }
    let response;
    try {
      response = await fetch(url, init);
    } catch {
      return err("Could not reach the server. Check your connection and try again.");
    }
    let json;
    try {
      json = await response.json();
    } catch {
      json = void 0;
    }
    if (!response.ok) {
      return err(errorMessage(json, response.status));
    }
    if (json === void 0) {
      return err("The server sent a reply that could not be read.");
    }
    return ok(json);
  }
  var ApiClient = class {
    /**
     * GET /posts, optionally only one medium (Stories 1 and 3).
     *
     * @param {string} medium the medium to show, or "" for every post
     * @returns {Promise<Result<Post[], string>>} the posts, newest first, or an error message
     */
    async listPosts(medium = "") {
      const url = medium === "" ? "posts" : "posts?medium=" + encodeURIComponent(medium);
      return this.getPosts(url);
    }
    /**
     * GET /posts/top (Story 8).
     *
     * @returns {Promise<Result<Post[], string>>} up to 50 posts, most cheered first, or an error message
     */
    async topPosts() {
      return this.getPosts("posts/top");
    }
    /**
     * POST /posts (Story 2).
     *
     * @param {NewPost} input the fields of the new post
     * @returns {Promise<Result<Post, string>>} the new post, or an error message
     */
    async createPost(input) {
      return this.sendForPost("posts", input);
    }
    /**
     * POST /posts/:id/comments (Story 4).
     *
     * @param {number} id the post to comment on
     * @param {NewComment} input the comment
     * @returns {Promise<Result<Post, string>>} the updated post, or an error message
     */
    async addComment(id, input) {
      return this.sendForPost("posts/" + id + "/comments", input);
    }
    /**
     * POST /posts/:id/cheers (Story 7).
     *
     * @param {number} id the post to cheer
     * @returns {Promise<Result<Post, string>>} the updated post, or an error message
     */
    async cheerPost(id) {
      return this.sendForPost("posts/" + id + "/cheers", void 0);
    }
    async getPosts(url) {
      const reply = await request("GET", url, void 0);
      if (!reply.ok) {
        return err(reply.error);
      }
      const posts = parsePosts(reply.value);
      if (posts === void 0) {
        return err("The server sent posts that could not be understood.");
      }
      return ok(posts);
    }
    async sendForPost(url, body) {
      const reply = await request("POST", url, body);
      if (!reply.ok) {
        return err(reply.error);
      }
      const post = parsePost(reply.value);
      if (post === void 0) {
        return err("The server sent a post that could not be understood.");
      }
      return ok(post);
    }
  };

  // src/view/posts.ts
  function cheerText(count) {
    if (count === 0) {
      return "No cheers yet";
    }
    if (count === 1) {
      return "1 cheer";
    }
    return count + " cheers";
  }
  function commentsHeading(count) {
    if (count === 0) {
      return "No comments yet. Be the first to leave a suggestion.";
    }
    if (count === 1) {
      return "1 comment";
    }
    return count + " comments";
  }
  function mediumLabel(medium) {
    return medium.charAt(0).toUpperCase() + medium.slice(1);
  }
  function byline(username) {
    return "by " + username;
  }
  function feedHeading(view, medium) {
    if (view === "top") {
      return "Most cheered posts (top 50)";
    }
    if (medium === "") {
      return "Latest posts";
    }
    return "Latest " + medium + " posts";
  }
  function emptyMessage(view, medium) {
    if (view === "top") {
      return "Nothing here yet. Share a work in progress, then cheer the posts you like.";
    }
    if (medium === "") {
      return "No posts yet. Be the first to share a work in progress!";
    }
    return "No " + medium + " posts yet. Try another medium, or share one yourself.";
  }

  // src/ui/dom.ts
  function element(tag, className = "", text = "") {
    const node = document.createElement(tag);
    if (className !== "") {
      node.className = className;
    }
    if (text !== "") {
      node.textContent = text;
    }
    return node;
  }
  function showText(node, text) {
    node.textContent = text;
    node.hidden = false;
  }
  function hideText(node) {
    node.textContent = "";
    node.hidden = true;
  }
  function findElement(id) {
    const node = document.getElementById(id);
    if (node === null) {
      throw new Error("index.html has no element with id '" + id + "'");
    }
    return node;
  }
  function findForm(id) {
    const node = findElement(id);
    if (!(node instanceof HTMLFormElement)) {
      throw new Error("#" + id + " must be a form");
    }
    return node;
  }
  function findInput(id) {
    const node = findElement(id);
    if (!(node instanceof HTMLInputElement)) {
      throw new Error("#" + id + " must be an input");
    }
    return node;
  }
  function findTextArea(id) {
    const node = findElement(id);
    if (!(node instanceof HTMLTextAreaElement)) {
      throw new Error("#" + id + " must be a textarea");
    }
    return node;
  }
  function findSelect(id) {
    const node = findElement(id);
    if (!(node instanceof HTMLSelectElement)) {
      throw new Error("#" + id + " must be a select");
    }
    return node;
  }
  function findButton(id) {
    const node = findElement(id);
    if (!(node instanceof HTMLButtonElement)) {
      throw new Error("#" + id + " must be a button");
    }
    return node;
  }

  // src/ui/postCard.ts
  var PostCard = class {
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
      this.root = element("article", "post");
      const image = document.createElement("img");
      image.className = "photo";
      image.src = post.photo;
      image.alt = "Work in progress: " + post.title;
      image.addEventListener("error", () => {
        image.replaceWith(element("p", "photo-missing", "This photo could not be loaded."));
      });
      const details = element("div", "post-details");
      details.append(element("h3", "post-title", post.title));
      const meta = element("p", "post-meta");
      meta.append(element("span", "badge", mediumLabel(post.medium)), " ", byline(post.username));
      details.append(meta);
      if (post.description !== "") {
        details.append(element("p", "post-description", post.description));
      }
      const cheerRow = element("div", "cheer-row");
      this.cheerButton = document.createElement("button");
      this.cheerButton.type = "button";
      this.cheerButton.className = "cheer-button";
      this.cheerButton.textContent = "Cheer this post";
      this.cheerCount = element("span", "cheer-count");
      cheerRow.append(this.cheerButton, this.cheerCount);
      this.commentTitle = element("h4", "comments-title");
      this.commentList = element("ul", "comments");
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
      this.errorText = element("p", "error");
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
      this.cheerCount.textContent = cheerText(post.cheers);
      this.commentTitle.textContent = commentsHeading(post.comments.length);
      this.commentList.replaceChildren();
      for (const comment of post.comments) {
        const item = element("li", "comment");
        item.append(element("span", "comment-author", comment.username), element("span", "comment-text", comment.text));
        this.commentList.append(item);
      }
    }
    async cheer() {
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
    async comment() {
      hideText(this.errorText);
      this.commentButton.disabled = true;
      const result = await this.client.addComment(this.post.id, {
        username: this.nameInput.value.trim(),
        text: this.textInput.value.trim()
      });
      this.commentButton.disabled = false;
      if (!result.ok) {
        showText(this.errorText, result.error);
        return;
      }
      this.textInput.value = "";
      this.show(result.value);
    }
  };

  // src/ui/feedPanel.ts
  var FeedPanel = class {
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
      this.container.replaceChildren(element("p", "message", text));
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
        this.container.append(new PostCard(post, this.client).getElement());
      }
    }
  };

  // src/ui/postForm.ts
  var PostForm = class {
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
      this.form = findForm("post-form");
      this.titleInput = findInput("post-title");
      this.usernameInput = findInput("post-username");
      this.mediumSelect = findSelect("post-medium");
      this.photoInput = findInput("post-photo");
      this.descriptionInput = findTextArea("post-description");
      this.submitButton = findButton("post-submit");
      this.errorText = findElement("post-error");
      this.statusText = findElement("post-status");
      this.form.addEventListener("submit", (event) => {
        event.preventDefault();
        void this.submit();
      });
    }
    async submit() {
      hideText(this.errorText);
      hideText(this.statusText);
      this.submitButton.disabled = true;
      const result = await this.client.createPost({
        title: this.titleInput.value.trim(),
        username: this.usernameInput.value.trim(),
        medium: this.mediumSelect.value,
        photo: this.photoInput.value.trim(),
        description: this.descriptionInput.value.trim()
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
  };

  // src/ui/page.ts
  var Page = class {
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
      this.heading.textContent = feedHeading(this.view, medium);
      this.panel.showMessage("Loading posts...");
      const result = this.view === "top" ? await this.client.topPosts() : await this.client.listPosts(medium);
      if (thisRequest !== this.requestCount) {
        return;
      }
      if (!result.ok) {
        this.panel.showMessage("Could not load posts: " + result.error);
        return;
      }
      this.panel.showPosts(result.value, emptyMessage(this.view, medium));
    }
  };

  // src/browser.ts
  var page = new Page(new ApiClient());
  void page.start();
})();
//# sourceMappingURL=app.js.map
