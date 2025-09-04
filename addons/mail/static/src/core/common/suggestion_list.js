import { Component, onPatched, useExternalListener, useRef } from "@odoo/owl";

export class SuggestionList extends Component {
    static template = "mail.SuggestionList";
    static components = {};
    static props = {
        document: { validate: (doc) => doc.constructor.name === "HTMLDocument" },
        close: Function,
        state: Object,
        onHovered: Function,
        onSelected: Function,
    };

    setup() {
        const ref = useRef("root");
        onPatched(() => {
            const activeCommand = ref.el?.querySelector(".o-mail-Composer-suggestion.active");
            if (activeCommand) {
                activeCommand.scrollIntoView({ block: "nearest", inline: "nearest" });
            }
        });
        this.mouseSelectionActive = false;
        useExternalListener(this.props.document, "mousemove", () => {
            this.mouseSelectionActive = true;
        });
    }

    template(type) {
        switch (type) {
            case "mail.canned.response":
                return "mail.SuggestionList.CannedResponse";
            default:
                return "";
        }
    }

    get suggestions() {
        return this.props.state.suggestions;
    }

    get currentIndex() {
        return this.props.state.currentIndex;
    }

    onScroll() {
        this.mouseSelectionActive = false;
    }

    onMouseEnter(index) {
        if (this.mouseSelectionActive) {
            this.props.onHovered(index);
        }
    }
}
