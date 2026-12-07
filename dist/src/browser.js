"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const api_1 = require("./client/api");
const page_1 = require("./ui/page");
const page = new page_1.Page(new api_1.ApiClient());
void page.start();
//# sourceMappingURL=browser.js.map