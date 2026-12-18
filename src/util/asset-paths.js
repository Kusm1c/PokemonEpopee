/**
 * The images the system ships are served from `systems/pe/static/`. Older data and the
 * compendiums still name the copies outside it, which The Forge answers with a 404.
 * Pure: scripts/test-asset-paths.mjs runs it.
 */
const LEGACY_ASSET = /(\/?)systems\/pe\/(images\/(?:item_icons|icons)|css\/images)\//g;

/** The same path (or text holding paths) pointing under `static/`; anything else unchanged. */
function fixAssetPath(value) {
    if (typeof value !== "string") return value;
    return value.replace(LEGACY_ASSET, "$1systems/pe/static/$2/");
}

export { fixAssetPath };
