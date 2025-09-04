import { test, expect } from "@odoo/hoot";
import { animationFrame, click } from "@odoo/hoot-dom";
import { ColorPicker } from "@web/core/color_picker/color_picker";
import { mountWithCleanup } from "@web/../tests/web_test_helpers";
import { ColorPickerGradientTab } from "@html_editor/main/font/color_picker_gradient_tab";

test("custom gradient must be defined", async () => {
    await mountWithCleanup(ColorPicker, {
        props: {
            state: {
                selectedColor: "",
                defaultTab: "gradient",
            },
            getUsedCustomColors: () => [],
            applyColor() {},
            applyColorPreview() {},
            applyColorResetPreview() {},
            colorPrefix: "",
            enabledTabs: ["gradient"],
            extraTabs: [{ name: "gradient", component: ColorPickerGradientTab }],
        },
    });
    await click(".o_custom_gradient_button");
    await animationFrame();
    expect(".gradient-colors input[type='range']").toHaveCount(2);
});
