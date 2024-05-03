import { after } from "@html_builder/utils/option_sequence";
import { Plugin } from "@html_editor/plugin";
import { registry } from "@web/core/registry";
import { rgbaToHex } from "@web/core/utils/colors";
import { withSequence } from "@html_editor/utils/resource";
import { FOOTER_COPYRIGHT } from "./footer_option_plugin";
import { HEADER_TEMPLATE } from "./header/header_option_plugin";
import { TopMenuVisibilityOption } from "./website_page_config_option";
import { BuilderAction } from "@html_builder/core/builder_action";
import { BreadcrumbOption } from "./breadcrumb_option_plugin";

export const TOP_MENU_VISIBILITY = after(HEADER_TEMPLATE);
export const HIDE_FOOTER = after(FOOTER_COPYRIGHT);

class WebsitePageConfigOptionPlugin extends Plugin {
    static id = "websitePageConfigOptionPlugin";
    static dependencies = ["history", "visibility"];
    static shared = [
        "setDirty",
        "setFooterVisible",
        "getVisibilityItem",
        "getFooterVisibility",
        "getTarget",
    ];
    resources = {
        builder_actions: {
            SetWebsiteHeaderVisibilityAction,
            SetWebsiteFooterVisibleAction,
            SetPageWebsiteDirtyAction,
            SetWebsiteBreadCrumbVisibilityAction,
        },
        builder_options: [
            withSequence(TOP_MENU_VISIBILITY, {
                OptionComponent: TopMenuVisibilityOption,
                selector:
                    "[data-main-object]:has(input.o_page_option_data[name='header_visible']) #wrapwrap > header",
                editableOnly: false,
                groups: ["website.group_website_designer"],
                props: {
                    doesPageOptionExist: this.doesPageOptionExist.bind(this),
                },
            }),
            {
                OptionComponent: BreadcrumbOption,
                selector: ".o_page_breadcrumb",
                editableOnly: false,
                groups: ["website.group_website_designer"],
                props: {
                    doesPageOptionExist: this.doesPageOptionExist.bind(this),
                },
            },
            withSequence(HIDE_FOOTER, {
                template: "website.HideFooterOption",
                selector:
                    "[data-main-object]:has(input.o_page_option_data[name='footer_visible']) #wrapwrap > footer",
                editableOnly: false,
                groups: ["website.group_website_designer"],
            }),
        ],
        target_show: this.onTargetVisibilityToggle.bind(this, true),
        target_hide: this.onTargetVisibilityToggle.bind(this, false),
        save_handlers: this.onSave.bind(this),
    };

    getTarget(type) {
        if (type === "header") {
            return this.document.querySelector("#wrapwrap > header");
        } else if (type === "breadcrumb") {
            return this.document.querySelector("#wrapwrap div.o_page_breadcrumb");
        }
        return null;
    }

    getVisibilityItem(selector) {
        const el = this.getTarget(selector);
        if (!el) {
            return "regular";
        }
        const isHidden = el.classList.contains("o_snippet_invisible");
        let isOverlay = null;
        if (selector === "header") {
            isOverlay = this.document
                .getElementById("wrapwrap")
                .classList.contains("o_header_overlay");
        } else if (selector === "breadcrumb") {
            isOverlay = this.document
                .querySelector("main")
                .classList.contains("o_breadcrumb_overlay");
        }
        return isOverlay ? "overTheContent" : isHidden ? "hidden" : "regular";
    }

    getFooterVisibility() {
        return this.document
            .querySelector("#wrapwrap > footer")
            .classList.contains("o_snippet_invisible");
    }

    getColorValue(selector, attribute, classPrefix) {
        const el = this.getTarget(selector);
        if (!el) {
            return null;
        }
        const matchingClass = [...el.classList].find((cls) => cls.startsWith(classPrefix));
        return matchingClass || rgbaToHex(el.style.getPropertyValue(attribute));
    }

    setDirty() {
        this.isDirty = true;
    }

    onSave() {
        if (!this.isDirty) {
            return;
        }
        const headerItem = this.getVisibilityItem("header");
        const breadcrumbItem = this.getVisibilityItem("breadcrumb");

        const pageOptions = {
            header_overlay: () => headerItem === "overTheContent",
            header_color: () => this.getColorValue("header", "background-color", "bg-"),
            header_text_color: () => this.getColorValue("header", "color", "text-"),
            header_visible: () => headerItem !== "hidden",
            footer_visible: () => !this.getFooterVisibility(),

            breadcrumb_overlay: () => breadcrumbItem === "overTheContent",
            breadcrumb_color: () => this.getColorValue("breadcrumb", "background-color", "bg-"),
            breadcrumb_text_color: () => this.getColorValue("breadcrumb", "color", "text-"),
            breadcrumb_visible: () => breadcrumbItem !== "hidden",
        };

        const args = {};
        for (const [pageOptionName, valueGetter] of Object.entries(pageOptions)) {
            if (this.doesPageOptionExist(pageOptionName)) {
                args[pageOptionName] = valueGetter();
            }
        }

        const mainObject = this.services.website.currentWebsite.metadata.mainObject;
        return Promise.all([this.services.orm.write(mainObject.model, [mainObject.id], args)]);
    }

    doesPageOptionExist(pageOptionName) {
        return this.document.querySelector(
            `[data-main-object]:has(input.o_page_option_data[name='${pageOptionName}'])`
        );
    }

    setFooterVisible(show) {
        const footerEl = this.document.querySelector("#wrapwrap > footer");
        footerEl.classList.toggle("d-none", !show);
        footerEl.classList.toggle("o_snippet_invisible", !show);
        this.dependencies.visibility.onOptionVisibilityUpdate(footerEl, show);
    }

    onTargetVisibilityToggle(show, target) {
        if (target.matches("#wrapwrap > header, #wrapwrap > footer")) {
            this.dependencies.history.ignoreDOMMutations(() => {
                target.classList.toggle("d-none", !show);
            });
        }
    }
}
export class BaseWebsitePageConfigAction extends BuilderAction {
    static id = "baseWebsitePageConfig";
    static dependencies = ["websitePageConfigOptionPlugin", "history", "visibility"];
    setup() {
        this.websitePageConfig = this.dependencies.websitePageConfigOptionPlugin;
        this.visibility = this.dependencies.visibility;
        this.history = this.dependencies.history;
        this.headerVisibilityHandlers = this.getVisibilityHandlers("header");
        this.breadcrumbVisibilityHandlers = this.getVisibilityHandlers("breadcrumb");
    }

    getVisibilityHandlers(type) {
        return {
            overTheContent: () => {
                this.setOverlay(type, true);
                this.setVisible(type, false);
            },
            regular: () => {
                this.setOverlay(type, false);
                this.setVisible(type, false);
                this.resetColor(type);
                this.resetTextColor(type);
            },
            hidden: () => {
                this.setOverlay(type, false);
                this.setVisible(type, true);
                this.resetColor(type);
                this.resetTextColor(type);
            },
        };
    }

    setOverlay(type, shouldApply) {
        const selector = type === "header" ? "#wrapwrap" : type === "breadcrumb" ? "main" : null;
        const el = this.document.querySelector(selector);
        el.classList.toggle(`o_${type}_overlay`, shouldApply);
        this.document.defaultView.dispatchEvent(new Event("resize"));
    }

    setVisible(type, shouldApply) {
        const el = this.websitePageConfig.getTarget(type);
        el.classList.toggle("d-none", shouldApply);
        el.classList.toggle("o_snippet_invisible", shouldApply);
        this.visibility.onOptionVisibilityUpdate(el, !shouldApply);
    }

    resetColor(type) {
        const el = this.websitePageConfig.getTarget(type);
        el.style.removeProperty("background-color");
        el.classList.forEach((cls) => {
            if (cls.startsWith("bg-o-color-")) {
                el.classList.remove(cls);
            }
        });
    }

    resetTextColor(type) {
        const el = this.websitePageConfig.getTarget(type);
        if (!el) {
            return;
        }
        el.style.removeProperty("color");
        el.classList.forEach((cls) => {
            if (cls.startsWith("text-o-color-")) {
                el.classList.remove(cls);
            }
        });
    }
}

export class SetWebsiteHeaderVisibilityAction extends BaseWebsitePageConfigAction {
    static id = "setWebsiteHeaderVisibility";
    apply({ editingElement, value: headerPositionValue }) {
        const lastValue = this.websitePageConfig.getVisibilityItem("header");
        this.history.applyCustomMutation({
            apply: () => this.headerVisibilityHandlers[headerPositionValue](),
            revert: () => this.headerVisibilityHandlers[lastValue](),
        });

        this.websitePageConfig.setDirty();
    }
    isApplied({ editingElement, value }) {
        return this.websitePageConfig.getVisibilityItem("header") === value;
    }
}
export class SetWebsiteBreadCrumbVisibilityAction extends BaseWebsitePageConfigAction {
    static id = "setWebsiteBreadCrumbVisibility";
    isApplied({ value }) {
        return this.websitePageConfig.getVisibilityItem("breadcrumb") === value;
    }
    apply({ value }) {
        const lastValue = this.websitePageConfig.getVisibilityItem("breadcrumb");
        this.history.applyCustomMutation({
            apply: () => this.breadcrumbVisibilityHandlers[value](),
            revert: () => this.breadcrumbVisibilityHandlers[lastValue](),
        });
        this.websitePageConfig.setDirty();
    }
}
export class SetWebsiteFooterVisibleAction extends BaseWebsitePageConfigAction {
    static id = "setWebsiteFooterVisible";
    isApplied({ editingElement }) {
        return !this.websitePageConfig.getFooterVisibility();
    }
    apply({ editingElement }) {
        this.websitePageConfig.setFooterVisible(true);
        this.websitePageConfig.setDirty();
    }
    clean({ editingElement }) {
        this.websitePageConfig.setFooterVisible(false);
        this.websitePageConfig.setDirty();
    }
}

export class SetPageWebsiteDirtyAction extends BaseWebsitePageConfigAction {
    static id = "setPageWebsiteDirty";
    apply({ editingElement }) {
        this.websitePageConfig.setDirty();
    }
}

registry
    .category("website-plugins")
    .add(WebsitePageConfigOptionPlugin.id, WebsitePageConfigOptionPlugin);
