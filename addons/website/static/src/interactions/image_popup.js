import { registry } from "@web/core/registry";
import { BaseLightbox } from "./base_lightbox_popup";

export class ImagePopUp extends BaseLightbox {
    static selector = "img.o_image_popup:not(.s_image_gallery .o_image_popup)";
    dynamicContent = {
        _root: {
            "t-on-click": this.onClickImg
        },
    };

    onClickImg(ev) {
        if (ev.currentTarget.closest("a") || ev.currentTarget.closest(".modal")) {
            return;
        }

        const clone = ev.currentTarget.cloneNode(true);
        this.openLightbox("website.image.lightbox", { image: clone }, { backdrop: true });
    }

    onLightboxClick(ev) {
        if (ev.target.nodeName !== "IMG") {
            const modalInstance = Modal.getInstance(this.modalEl);
            if (modalInstance) modalInstance.hide();
        }
    }
}

registry
    .category("public.interactions")
    .add("website.image_popup", ImagePopUp);
