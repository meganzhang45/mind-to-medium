"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.element = element;
exports.showText = showText;
exports.hideText = hideText;
exports.findElement = findElement;
exports.findForm = findForm;
exports.findInput = findInput;
exports.findTextArea = findTextArea;
exports.findSelect = findSelect;
exports.findButton = findButton;
/**
 * Creates an element whose text is set safely (never as HTML).
 *
 * @param {string} tag the tag name, such as "p"
 * @param {string} className a CSS class, or "" for none
 * @param {string} text the text inside, or "" for none
 * @returns {HTMLElement} the new element
 */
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
/**
 * Shows a message in an element that is hidden when empty.
 *
 * @param {HTMLElement} node the element
 * @param {string} text the message
 */
function showText(node, text) {
    node.textContent = text;
    node.hidden = false;
}
/**
 * @param {HTMLElement} node the element to empty and hide
 */
function hideText(node) {
    node.textContent = "";
    node.hidden = true;
}
/**
 * @param {string} id an element id from index.html
 * @returns {HTMLElement} the element
 * @throws {Error} if the page has no such element
 */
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
//# sourceMappingURL=dom.js.map