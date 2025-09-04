import { Plugin } from "@html_editor/plugin";
import { fillEmpty } from "@html_editor/utils/dom";
import { isEmpty, isNotEditableNode } from "@html_editor/utils/dom_info";
import { closestElement } from "@html_editor/utils/dom_traversal";
import { withSequence } from "@html_editor/utils/resource";

const carretClass = "o-horizontal-carret";
const placeholderAttribute = "data-selection-placeholder";

export class SelectionPlaceholderPlugin extends Plugin {
    static id = "selectionPlaceholder";
    static dependencies = ["baseContainer", "history"];
    resources = {
        normalize_handlers: withSequence(0, this.updatePlaceholders.bind(this)),
        selectionchange_handlers: (selectionData) => this.onSelectionChange(selectionData),
        clean_for_save_handlers: ({ root }) => this.cleanPlaceholders(root),
        power_buttons_visibility_predicates: ({ anchorNode }) =>
            !closestElement(anchorNode, `[${placeholderAttribute}]`),
        is_selection_blocker_predicates: isNotEditableNode,
        move_node_blacklist_selectors: "[data-selection-placeholder]",
        system_classes: carretClass,
        system_attributes: placeholderAttribute,
    };

    updatePlaceholders() {
        this.persistPlaceholders();
        this.cleanPlaceholders();
        // Add placeholders at the beginning and end of the document.
        const wasEmpty = isEmpty(this.editable);
        this.editable.prepend(this.createPlaceholder());
        if (!wasEmpty) {
            // Do not insert two placeholders if that's all there is in the editor.
            this.editable.append(this.createPlaceholder());
        }
        // Add placeholders before and after every blocker where necessary.
        const selectionBlockers = this.getSelectionBlockers();
        for (const selectionBlocker of selectionBlockers) {
            for (const [insert, sibling] of Object.entries({ before: "previous", after: "next" })) {
                if (selectionBlockers.includes(selectionBlocker[`${sibling}Sibling`])) {
                    selectionBlocker[insert](this.createPlaceholder());
                }
            }
        }
    }

    cleanPlaceholders(root = this.editable) {
        for (const placeholder of root.querySelectorAll(`[${placeholderAttribute}]`)) {
            placeholder.remove();
        }
    }

    persistPlaceholders() {
        for (const placeholder of this.editable.querySelectorAll(`[${placeholderAttribute}]`)) {
            if (!isEmpty(placeholder)) {
                placeholder.removeAttribute(placeholderAttribute);
            }
        }
    }

    /**
     * @returns {Element}
     */
    createPlaceholder() {
        const placeholder = this.dependencies.baseContainer.createBaseContainer();
        fillEmpty(placeholder);
        placeholder.setAttribute(placeholderAttribute, "");
        return placeholder;
    }

    /**
     * @returns {Element[]}
     */
    getSelectionBlockers() {
        const predicates = this.getResource("is_selection_blocker_predicates");
        const isSelectionBlocker = (block) => predicates.some((p) => p(block));
        // This assumes there are only blocks at the root level:
        return [...this.editable.children].filter(isSelectionBlocker);
    }

    /**
     *
     * @param {import("@html_editor/core/selection_plugin").SelectionData} selectionData
     * @returns
     */
    onSelectionChange(selectionData) {
        for (const placeholder of this.editable.querySelectorAll(`[${placeholderAttribute}]`)) {
            placeholder.classList.remove(carretClass);
        }
        if (!selectionData.editableSelection.isCollapsed) {
            return;
        }
        const anchor = closestElement(selectionData.editableSelection.anchorNode);
        if (anchor?.hasAttribute(placeholderAttribute)) {
            if (anchor.nextSibling) {
                // Make the carret blink:
                anchor.classList.add(carretClass);
            } else {
                // If it's at the bottom of the document, just persist immediately.
                anchor.removeAttribute(placeholderAttribute);
                this.dependencies.history.addStep();
            }
        }
    }
}
