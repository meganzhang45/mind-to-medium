/**
 * Creates an element whose text is set safely (never as HTML).
 *
 * @param {string} tag the tag name, such as "p"
 * @param {string} className a CSS class, or "" for none
 * @param {string} text the text inside, or "" for none
 * @returns {HTMLElement} the new element
 */
export function element(tag: string, className: string = "", text: string = ""): HTMLElement {
    const node: HTMLElement = document.createElement(tag);
    if (className !== "") {
        node.className = className;
    }
    if (text !== "") {
        node.textContent = text;
    }
    return node;
}

/**
 * Shows a message in an element that is hidden when empty.
 *
 * @param {HTMLElement} node the element
 * @param {string} text the message
 */
export function showText(node: HTMLElement, text: string): void {
    node.textContent = text;
    node.hidden = false;
}

/**
 * @param {HTMLElement} node the element to empty and hide
 */
export function hideText(node: HTMLElement): void {
    node.textContent = "";
    node.hidden = true;
}

/**
 * @param {string} id an element id from index.html
 * @returns {HTMLElement} the element
 * @throws {Error} if the page has no such element
 */
export function findElement(id: string): HTMLElement {
    const node: HTMLElement | null = document.getElementById(id);
    if (node === null) {
        throw new Error("index.html has no element with id '" + id + "'");
    }
    return node;
}

export function findForm(id: string): HTMLFormElement {
    const node: HTMLElement = findElement(id);
    if (!(node instanceof HTMLFormElement)) {
        throw new Error("#" + id + " must be a form");
    }
    return node;
}

export function findInput(id: string): HTMLInputElement {
    const node: HTMLElement = findElement(id);
    if (!(node instanceof HTMLInputElement)) {
        throw new Error("#" + id + " must be an input");
    }
    return node;
}

export function findTextArea(id: string): HTMLTextAreaElement {
    const node: HTMLElement = findElement(id);
    if (!(node instanceof HTMLTextAreaElement)) {
        throw new Error("#" + id + " must be a textarea");
    }
    return node;
}

export function findSelect(id: string): HTMLSelectElement {
    const node: HTMLElement = findElement(id);
    if (!(node instanceof HTMLSelectElement)) {
        throw new Error("#" + id + " must be a select");
    }
    return node;
}

export function findButton(id: string): HTMLButtonElement {
    const node: HTMLElement = findElement(id);
    if (!(node instanceof HTMLButtonElement)) {
        throw new Error("#" + id + " must be a button");
    }
    return node;
}