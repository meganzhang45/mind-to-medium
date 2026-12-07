export type FeedView = "latest" | "top";

/**
 * @param {number} count how many cheers a post has
 * @returns {string} "No cheers yet", "1 cheer", or "<count> cheers"
 */
export function cheerText(count: number): string {
    if (count === 0) {
        return "No cheers yet";
    }
    if (count === 1) {
        return "1 cheer";
    }
    return count + " cheers";
}

/**
 * @param {number} count how many comments a post has
 * @returns {string} the heading shown above a post's comments
 */
export function commentsHeading(count: number): string {
    if (count === 0) {
        return "No comments yet. Be the first to leave a suggestion.";
    }
    if (count === 1) {
        return "1 comment";
    }
    return count + " comments";
}

/**
 * @param {string} medium a medium such as "painting"
 * @returns {string} the medium with a capital letter, such as "Painting"
 */
export function mediumLabel(medium: string): string {
    return medium.charAt(0).toUpperCase() + medium.slice(1);
}

/**
 * @param {string} username who posted
 * @returns {string} "by <username>"
 */
export function byline(username: string): string {
    return "by " + username;
}

/**
 * @param {FeedView} view which list is showing
 * @param {string} medium the medium filter, or "" for none
 * @returns {string} the heading above the list of posts
 */
export function feedHeading(view: FeedView, medium: string): string {
    if (view === "top") {
        return "Most cheered posts (top 50)";
    }
    if (medium === "") {
        return "Latest posts";
    }
    return "Latest " + medium + " posts";
}

/**
 * @param {FeedView} view which list is showing
 * @param {string} medium the medium filter, or "" for none
 * @returns {string} what to tell the user when there is nothing to show
 */
export function emptyMessage(view: FeedView, medium: string): string {
    if (view === "top") {
        return "Nothing here yet. Share a work in progress, then cheer the posts you like.";
    }
    if (medium === "") {
        return "No posts yet. Be the first to share a work in progress!";
    }
    return "No " + medium + " posts yet. Try another medium, or share one yourself.";
}