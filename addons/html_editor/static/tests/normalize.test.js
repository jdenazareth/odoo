import { test } from "@odoo/hoot";
import { testEditor } from "./_helpers/editor";
import { unformat } from "./_helpers/format";

test("should remove empty class attribute", async () => {
    // content after is compared after cleaning up DOM
    await testEditor({
        contentBefore: '<div class=""></div>',
        contentAfter: "<div><br></div>",
    });
});

test("should place images out of `[data-oe-zws-empty-inline]`", async () => {
    await testEditor({
        contentBefore: unformat(`
            <div>
                <strong data-oe-zws-empty-inline=""><img src="#"></strong>
            </div>
        `),
        contentAfter: unformat(`
            <div>
                <img src="#">
            </div>
        `),
    });
});
