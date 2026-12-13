import { MigrationBase } from "../base.js";
import { CAPTURE_SCHEMA_VERSION, convertCaptureItem } from "../capture-124.js";
import { sourceIdOf } from "./118-accuracy.js";

/**
 * Epopee: the capture check wants a high roll (system/capture.js). Poke Balls and capture
 * rules already on actors or in the world change sign; the compendiums are fixed by the
 * lot pe-capture.
 */
class Migration124Capture extends MigrationBase {
    static version = CAPTURE_SCHEMA_VERSION;

    /** @type {MigrationBase['updateItem']} */
    async updateItem(item) {
        convertCaptureItem(item, sourceIdOf(item));
    }
}

export { Migration124Capture };
