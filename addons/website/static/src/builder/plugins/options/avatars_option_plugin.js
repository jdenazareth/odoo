import { Plugin } from "@html_editor/plugin";
import { registry } from "@web/core/registry";
import { BuilderAction } from "@html_builder/core/builder_action";
import { renderToElement } from "@web/core/utils/render";
import { AvatarsOption } from "./avatars_option";

class AvatarsOptionPlugin extends Plugin {
    static id = "customersAvatarOption";
    selector = ".s_avatars";
    resources = {
        builder_options: [
            {
                OptionComponent: AvatarsOption,
                template: "website.AvatarsOption",
                selector: this.selector,
            },
        ],
        builder_actions: {
            avatarsAddContent: AvatarsAddContentAction,
        },
        so_content_addition_selector: [".s_avatars"],
    };
}

class AvatarsAddContentAction extends BuilderAction {
    static id = "avatarsAddContent";
    static dependencies = ["builderOptions"];

    isApplied({ editingElement, params }) {
        return !!editingElement.querySelector(params.elSelector);
    }

    apply({ editingElement, isPreviewing, params }) {
        if (isPreviewing) {
            return;
        } else if (editingElement.querySelector(params.elSelector)) {
            editingElement.querySelector(params.elSelector).remove();
        } else {
            const elToAdd = renderToElement(params.elView);
            const parentEl = editingElement.querySelector(params.elParent) || editingElement;
            parentEl.append(elToAdd);
        }
    }
}


registry.category("website-plugins").add(AvatarsOptionPlugin.id, AvatarsOptionPlugin);
