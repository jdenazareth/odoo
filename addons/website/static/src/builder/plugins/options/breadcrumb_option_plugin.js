import { BaseOptionComponent } from "@html_builder/core/utils";
import { BaseVisibilityOption } from "./base_visibility_option_plugin";

export class BreadcrumbOption extends BaseOptionComponent {
    static template = "website.BreadcrumbOption";
    static components = {
        BaseVisibilityOption,
    };
    static props = {
        doesPageOptionExist: Function,
    };
}
