"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ok = ok;
exports.err = err;
/**
 * Success wrapper.
 */
function ok(value) {
    return { ok: true, value: value };
}
/**
 * Error wrapper.
 */
function err(error) {
    return { ok: false, error: error };
}
//# sourceMappingURL=result.js.map