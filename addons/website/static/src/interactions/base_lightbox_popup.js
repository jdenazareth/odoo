import { Interaction } from "@web/public/interaction";
import { renderToElement } from "@web/core/utils/render";

export class BaseLightbox extends Interaction {
    setup() {
        this.modalEl = null;
        this.onModalKeydownBound = this.onModalKeydown.bind(this);
        this.onLightboxClickBound = this.onLightboxClick.bind(this);
    }

    /**
     * Opens a generic lightbox modal
     * @param {string} template - QWeb template name
     * @param {Object} context - rendering context
     * @param {Object} options - modal options
     */
    openLightbox(template, context) {
        this.modalEl = renderToElement(template, context);

        this.modalEl.addEventListener("hidden.bs.modal", () => {
            this.modalEl.classList.add("d-none");

            for (const backdropEl of this.modalEl.querySelectorAll(".modal-backdrop")) {
                backdropEl.remove();
            }

            const body = this.modalEl.querySelector(".modal-body.o_slideshow");
            this.services["public.interactions"].stopInteractions(body);

            this.modalEl.removeEventListener("keydown", this.onModalKeydownBound);
            this.modalEl.removeEventListener("click", this.onLightboxClickBound);
            this.modalEl.remove();
            this.modalEl = null;
        });

        this.modalEl.addEventListener("shown.bs.modal", () => {
            const body = this.modalEl.querySelector(".modal-body.o_slideshow");
            this.services["public.interactions"].startInteractions(body);
            this.modalEl.addEventListener("keydown", this.onModalKeydownBound);
            this.modalEl.addEventListener("click", this.onLightboxClickBound);
        }, { once: true });

        this.insert(this.modalEl, document.body);

        const modalBS = new Modal(this.modalEl, { keyboard: true, backdrop: true });
        modalBS.show();
    }

    onModalKeydown(ev) {
        if (ev.key === "Escape") {
            // If the user is connected as an editor, prevent the backend header from collapsing.
            ev.stopPropagation();
        }
    }

    onLightboxClick() { }
}
