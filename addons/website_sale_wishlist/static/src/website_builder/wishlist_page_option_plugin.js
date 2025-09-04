
import { Plugin } from "@html_editor/plugin";
import { BuilderAction } from "@html_builder/core/builder_action";
import { rpc } from "@web/core/network/rpc";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";

class WishlistPageOptionPlugin extends Plugin {
    static id = "wishlistPageOption";
    resources = {
        builder_options: {
            template: "website_sale_wishlist.WishlistPageOption",
            selector: ".o_wishlist_table",
            editableOnly: false,
            title: _t("Wishlist Page"),
            groups: ["website.group_website_designer"],
        },
        builder_actions: {
            WishlistGridColumnsAction,
            WishlistMobileColumnsAction,
            WishlistSetGapAction
        },
        save_handlers: this.onSave.bind(this),
    };

    async onSave() {
        const wishlistEl = this.editable.querySelector(".o_wishlist_table");
        if (!wishlistEl) return;

        const gridColumns = parseInt(wishlistEl.dataset.wishlist_grid_columns, 10) || 5;
        const mobileColumns = parseInt(wishlistEl.dataset.wishlist_mobile_columns, 10) || 2;
        const gap = wishlistEl.style.getPropertyValue("--o-wsale-wishlist-grid-gap") || "16px";

        return rpc("/shop/config/website", {
            wishlist_grid_columns: gridColumns,
            wishlist_mobile_columns: mobileColumns,
            wishlist_gap: gap,
        });
    }
}

export class WishlistGridColumnsAction extends BuilderAction {
    static id = "wishlistGridColumns";

    isApplied({ editingElement, value }) {
        return (parseInt(editingElement?.dataset?.wishlist_grid_columns, 10) || 5) === value;
    }
    getValue({ editingElement }) {
        return parseInt(editingElement?.dataset?.wishlist_grid_columns, 10) || 5;
    }
    apply({ editingElement, value }) {
        if (!editingElement) return;
        editingElement.dataset.wishlist_grid_columns = value;
    }
}

export class WishlistMobileColumnsAction extends BuilderAction {
    static id = "wishlistMobileColumns";

    isApplied({ editingElement, value }) {
        return (parseInt(editingElement?.dataset?.wishlist_mobile_columns, 10) || 2) === value;
    }
    getValue({ editingElement }) {
        return parseInt(editingElement?.dataset?.wishlist_mobile_columns, 10) || 2;
    }
    apply({ editingElement, value }) {
        if (!editingElement) return;
        editingElement.dataset.wishlist_mobile_columns = value;
    }
}

export class WishlistSetGapAction extends BuilderAction {
    static id = "wishlistSetGap";

    isApplied() {
        return true;
    }

    getValue({ editingElement }) {
        return editingElement?.style.getPropertyValue("--o-wsale-wishlist-grid-gap");
    }

    apply({ editingElement, value }) {
        if (!editingElement) return;
        editingElement.style.setProperty("--o-wsale-wishlist-grid-gap", value);
    }
}

registry
    .category("website-plugins")
    .add(WishlistPageOptionPlugin.id, WishlistPageOptionPlugin);
