import { BaseOptionComponent, useDomState } from "@html_builder/core/utils";
import { BorderConfigurator } from "@html_builder/plugins/border_configurator_option";

export class AvatarsOption extends BaseOptionComponent {
    static template = "website.AvatarsOption";
    static components = {
        BorderConfigurator,
    };

    setup() {
        super.setup();
        this.domState = useDomState((el) => {
            const hasLabel = !!el.querySelector(".s_avatars_label");
            const usesLayoutColumn = el.classList.contains("flex-column");
            return {
                hasLabel,
                usesLayoutColumn,
            };
        });
    }
}
