import { POPUP_IMAGE } from "@html_builder/utils/option_sequence";
import { registry } from "@web/core/registry";
import { Plugin } from "@html_editor/plugin";
import { withSequence } from "@html_editor/utils/resource";
import { BuilderAction } from "@html_builder/core/builder_action";

export class ImagePopUpOptionPlugin extends Plugin {
    static id = "imagePopUpOption";
    static dependencies = [];
    resources = {
        builder_options: [
            withSequence(POPUP_IMAGE, {
                template: "website.ImagePopUpOption",
                selector: "img",
                exclude: "a img, header img, footer img",
            }),
        ],
        builder_actions: { SetPopUpOnClickAction },
    };
}

class SetPopUpOnClickAction extends BuilderAction {
    static id = "setPopUpOnClick";
    isApplied({ editingElement }) {
        return editingElement.classList.contains("o_image_popup");
    }
    apply({ editingElement }) {
        const imageEl = editingElement.closest("img");
        const isPopupEnabled = imageEl.classList.contains("o_image_popup");
        if (imageEl) {
            imageEl.classList.toggle("o_image_popup", !isPopupEnabled);
        }
    }
}

registry.category("website-plugins").add(ImagePopUpOptionPlugin.id, ImagePopUpOptionPlugin);
