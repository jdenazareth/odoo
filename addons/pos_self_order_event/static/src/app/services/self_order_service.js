import { patch } from "@web/core/utils/patch";
import { SelfOrder } from "@pos_self_order/app/services/self_order_service";
import { getOrderLineValues } from "../services/card_utils";

patch(SelfOrder.prototype, {
    initData() {
        this.data.connectWebSocket("UPDATE_AVAILABLE_SEATS", (data) => {
            for (const ev of data) {
                const event = this.models["event.event"].get(ev.event_id);
                if (event) {
                    event.seats_available = ev.seats_available;
                } else {
                    continue;
                }

                for (const ticket of ev.event_ticket_ids) {
                    const eventTicket = this.models["event.event.ticket"].get(ticket.ticket_id);
                    if (eventTicket) {
                        eventTicket.seats_available = ticket.seats_available;
                    }
                }

                for (const slot of ev.event_slot_ids) {
                    const eventSlot = this.models["event.slot"].get(slot.slot_id);
                    if (eventSlot) {
                        eventSlot.seats_available = slot.seats_available;
                    }
                }
            }
        });

        this.createDummyProductForEvents();
        super.initData();
        for (const categoryId in this.productByCategIds) {
            this.productByCategIds[categoryId] = this.productByCategIds[categoryId].filter(
                (product) => product.self_order_visible !== false
            );
        }
    },

    async addToCart(
        productTemplate,
        qty,
        customer_note,
        selectedValues = {},
        customValues = {},
        comboValues = {}
    ) {
        if (productTemplate.service_tracking === "event") {
            const values = getOrderLineValues(
                this,
                productTemplate,
                qty,
                customer_note,
                selectedValues,
                customValues,
                comboValues
            );

            const newLine = this.models["pos.order.line"].create(values);

            const lineToMerge = this.currentOrder.lines.find(
                (l) => l.canBeMergedWith(newLine) && l.id !== newLine.id
            );
            if (lineToMerge) {
                lineToMerge.setQuantity(lineToMerge.qty + newLine.qty);
                newLine.delete();
            }
            return newLine;
        }

        return super.addToCart(
            productTemplate,
            qty,
            customer_note,
            selectedValues,
            customValues,
            comboValues
        );
    },

    createDummyProductForEvents() {
        for (const event of this.models["event.event"].getAll()) {
            const eventTicketWithProduct = event.event_ticket_ids.filter(
                (ticket) => ticket.product_id
            );
            if (!eventTicketWithProduct.length) {
                continue;
            }

            const categIds = eventTicketWithProduct.flatMap(
                (ticket) => ticket.product_id.pos_categ_ids
            );
            const taxeIds = eventTicketWithProduct.flatMap((ticket) => ticket.product_id.taxes_id);

            this.models["product.template"].create({
                id: `dummy_${event.id}`,
                available_in_pos: true,
                display_name: event.name,
                name: event.name,
                pos_categ_ids: categIds.map((categ) => ["link", categ]),
                taxes_id: taxeIds.map((tax) => ["link", tax]),
                _event_id: event.id,
                self_order_available: true,
                self_order_visible: true,
            });

            // Disable original ticket products
            for (const ticket of event.event_ticket_ids) {
                const productTmpl = ticket.product_id?.product_tmpl_id;
                if (productTmpl) {
                    productTmpl.self_order_visible = false;
                }
            }
        }
    },
});
