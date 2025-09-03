import { Component, useState, onMounted, useRef, onWillUnmount } from "@odoo/owl";
import { BuilderComponent } from "./builder_component";
import { BuilderRow } from "./builder_row";

import { basicContainerBuilderComponentProps, useBuilderComponent } from "../utils";

export class BuilderOverlayPanel extends Component {
    static template = "html_builder.BuilderOverlayPanel";
    static components = { BuilderComponent, BuilderRow };
    static props = {
        ...basicContainerBuilderComponentProps,
        label: { type: String, optional: false },
        class: { type: String, option: true },
        icon: { type: String, optional: true },
        slots: { type: Object, optional: true },
        withRow: { type: Object, optional: true },
        fullHeight: { type: Boolean, optional: true },
    };
    static defaultProps = {
        class: "btn-secondary",
        icon: "fa-paint-brush",
        withRow: true,
        fullHeight: false,
    };

    setup() {
        useBuilderComponent();
        this.overlayPanelRef = useRef("overlayPanel");
        const buttonRef = useRef("openButton");
        this.state = useState({
            block: "",
        });
        onMounted(() => {
            this.optionsContainerEls = document.querySelectorAll(
                "div.options-container:not(.options-container-overlay)"
            );

            const top = document.querySelector(".o_customize_tab").getBoundingClientRect().top + 1;
            const bot = document.querySelector(".o_customize_tab").getBoundingClientRect().bottom;

            const overlayPanel = this.overlayPanelRef.el;
            overlayPanel.style.top = top + "px";
            overlayPanel.style.height = bot - top + "px";

            const optionsContainerEl = buttonRef.el.closest("div.options-container");
            this.state.block = optionsContainerEl.dataset.containerTitle;
            optionsContainerEl.parentElement.append(overlayPanel);
        });
        onWillUnmount(() => {
            this.toggleOptionContainers(true);
            this.overlayPanelRef.el.remove();
        });
    }

    updateDisplay(className) {
        const overlayPanel = this.overlayPanelRef.el;
        overlayPanel.classList.toggle("d-none", className === "d-none");
        overlayPanel.classList.toggle("slideIn", className === "slideIn");
        overlayPanel.classList.toggle("slideOut", className === "slideOut");
    }

    toggleOptionContainers(show) {
        this.optionsContainerEls.forEach((el) => el.classList.toggle("d-none", !show));
    }

    openOverlay() {
        this.updateDisplay("slideIn");
        setTimeout(() => this.toggleOptionContainers(false), 190);
    }

    closeOverlay() {
        this.toggleOptionContainers(true);
        this.updateDisplay("slideOut");
        setTimeout(() => this.updateDisplay("d-none"), 190);
    }

    onKeyUp(ev) {
        if (ev.keyCode == 9) {
            this.toggleOptionContainers(false);
        }
        if (ev.keyCode == 13) {
            this.closeOverlay();
        }
    }
}
