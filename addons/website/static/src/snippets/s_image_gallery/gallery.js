import { registry } from "@web/core/registry";

import { uniqueId } from "@web/core/utils/functions";
import { BaseLightbox } from "../../interactions/base_lightbox_popup";

export class Gallery extends BaseLightbox {
    static selector = ".s_image_gallery:not(.o_slideshow)";
    dynamicContent = {
        "img": {
            "t-on-click": this.onClickImg,
        },
    };

    setup() {
        super.setup();
        this.originalSources =
            [...this.el.querySelectorAll("img.o_image_popup")].map(img => img.getAttribute("src"));
    }

    /**
     * Called when an image is clicked. Opens a dialog to browse all the images
     * with a bigger size.
     *
     * @param {Event} ev
     */
    onClickImg(ev) {
        const clickedEl = ev.currentTarget;
        if (
            clickedEl.matches("a > img") ||
            !clickedEl.classList.contains("o_image_popup")
        ) {
            return;
        }

        let imageEls = this.el.querySelectorAll("img.o_image_popup");
        const currentImageEl = clickedEl.closest("img");
        const currentImageIndex = [...imageEls].indexOf(currentImageEl);
        // We need to reset the images to their original source because it might
        // have been changed by a mouse event (e.g. "hover effect" animation).
        imageEls = [...imageEls].map((el, i) => {
            const cloneEl = el.cloneNode(true);
            cloneEl.src = this.originalSources[i];
            return cloneEl;
        });

        const size = 0.8;
        const dimensions = {
            min_width: Math.round(window.innerWidth * size * 0.9),
            min_height: Math.round(window.innerHeight * size),
            max_width: Math.round(window.innerWidth * size * 0.9),
            max_height: Math.round(window.innerHeight * size),
            width: Math.round(window.innerWidth * size * 0.9),
            height: Math.round(window.innerHeight * size),
        };

        const milliseconds = this.el.dataset.interval || false;
        const lightboxTemplate = this.el.dataset.vcss === "002"
            ? "website.gallery.s_image_gallery_mirror.lightbox"
            : "website.gallery.slideshow.lightbox";

        this.openLightbox(lightboxTemplate, {
            images: imageEls,
            index: currentImageIndex,
            dim: dimensions,
            interval: milliseconds || 0,
            ride: !milliseconds ? "false" : "carousel",
            id: uniqueId("slideshow_"),
        }, { keyboard: true, backdrop: true });
    }

    /**
     * @param {MouseEvent} ev
     */
    onModalKeydown(ev) {
        if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
            const side = ev.key === "ArrowLeft" ? "prev" : "next";
            this.modalEl.querySelector(`.carousel-control-${side}`).click();
        }
        super.onModalKeydown(ev);
    }
}

registry
    .category("public.interactions")
    .add("website.gallery", Gallery);
