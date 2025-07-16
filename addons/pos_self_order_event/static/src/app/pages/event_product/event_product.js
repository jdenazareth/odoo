import { Component, onWillUnmount, useState, useRef, onMounted } from "@odoo/owl";
import { ComboStepper } from "@pos_self_order/app/components/combo_stepper/combo_stepper";
import { useSelfOrder } from "@pos_self_order/app/services/self_order_service";
import { useService } from "@web/core/utils/hooks";
import { useScrollShadow } from "@pos_self_order/app/utils/scroll_shadow_hook";
import { isValidEmail } from "@point_of_sale/utils";

export class EventProductPage extends Component {
    static template = "pos_self_order_event.EventProductPage";
    static props = ["eventTemplate"];
    static components = { ComboStepper };

    setup() {
        this.selfOrder = useSelfOrder();
        this.router = useService("router");
        this.notification = useService("notification");

        if (!this.props.eventTemplate) {
            this.goBack();
            return;
        }

        this.state = useState({
            qty: 1,
            showStickyTitle: false,
            selectedStep: this.steps[0],
            ticketQuantities: {},
            globalAnswers: {},
            ticketDetails: {},
            totalPrice: 0,
            selectedSlot: null,
        });

        this.eventNameRef = useRef("eventName");
        this.scrollContainerRef = useRef("scrollContainer");
        this.scrollShadow = useScrollShadow(this.scrollContainerRef);

        onMounted(() => {
            const eventNameEl = this.eventNameRef.el;
            if (eventNameEl) {
                this.observer = new IntersectionObserver(
                    ([entry]) => {
                        this.state.showStickyTitle = !entry.isIntersecting;
                    },
                    { root: null, threshold: 0 }
                );
                this.observer.observe(eventNameEl);
            }
        });

        onWillUnmount(() => {
            if (this.observer) {
                this.observer.unobserve(this.eventNameRef.el);
            }
        });
    }

    // Helpers & Getters

    imageUrl() {
        if (this.props.eventTemplate.image_1024) {
            return `/web/image?model=event.event&id=${this.props.eventTemplate.id}&field=image_1024`;
        }
        return "/pos_self_order_event/static/src/img/placeholder_thumbnail.png";
    }

    get eventName() {
        return this.props.eventTemplate.name;
    }

    get eventTickets() {
        return this.props.eventTemplate.event_ticket_ids;
    }

    get eventQuestions() {
        return this.props.eventTemplate.question_ids || [];
    }

    get globalQuestions() {
        return this.eventQuestions.filter((q) => q.once_per_order);
    }

    get perTicketQuestions() {
        return this.eventQuestions.filter((q) => !q.once_per_order);
    }

    isValidPhone(value) {
        return value && /^\+?[()\d\s-.]{8,18}$/.test(value);
    }

    isQuestionMissingMandatoryAnswer(question, value) {
        return !!(question.is_mandatory_answer && !value);
    }

    validateAnswers() {
        for (const question of this.globalQuestions) {
            const value = this.state.globalAnswers[question.id];

            if (question.is_mandatory_answer) {
                if (!value || String(value).trim() === "") {
                    return false;
                }
            }

            if (value && String(value).trim() !== "") {
                if (question.question_type === "email" && !isValidEmail(value)) {
                    return false;
                }
                if (question.question_type === "phone" && !this.isValidPhone(value)) {
                    return false;
                }
            }
        }

        for (const form of this.ticketForms) {
            const detailKey = `${form.ticketId}_${form.index}`;
            const answers = this.state.ticketDetails[detailKey] || {};

            for (const question of this.perTicketQuestions) {
                const value = answers[question.id]?.value;
                if (question.is_mandatory_answer) {
                    if (!value || String(value).trim() === "") {
                        return false;
                    }
                }

                if (value && String(value).trim() !== "") {
                    if (question.question_type === "email" && !isValidEmail(value)) {
                        return false;
                    }
                    if (question.question_type === "phone" && !this.isValidPhone(value)) {
                        return false;
                    }
                }
            }
        }

        return true;
    }

    get steps() {
        if (this.props.eventTemplate.event_slot_ids.length) {
            return [
                { id: "slot", name: "Slot Selection" },
                { id: "ticket", name: "Ticket selection" },
                { id: "info", name: "Fill information" },
            ];
        }
        return [
            { id: "ticket", name: "Ticket selection" },
            { id: "info", name: "Fill information" },
        ];
    }

    seatAvailability(ticket) {
        const event = this.selfOrder.models["event.event"].get(ticket?.event_id.id);
        if (event.seats_limited && !event.seats_available) {
            return false;
        }
        if (ticket.seats_available || (!ticket.seats_available && ticket.seats_max === 0)) {
            return true;
        } else {
            return false;
        }
    }

    get ticketForms() {
        const forms = [];
        for (const ticket of this.eventTickets) {
            const qty = this.state.ticketQuantities[ticket.id] || 0;
            for (let i = 1; i <= qty; i++) {
                forms.push({
                    ticketId: ticket.id,
                    ticketName: ticket.name,
                    index: i,
                });
            }
        }
        return forms;
    }

    isNextEnabled() {
        if (this.state.selectedStep.id === "slot") {
            return !!this.state.selectedSlot;
        } else if (this.state.selectedStep.id === "ticket") {
            return Object.values(this.state.ticketQuantities).some((qty) => qty > 0);
        } else if (this.state.selectedStep.id === "info") {
            return this.validateAnswers();
        }
        return false;
    }

    isBackVisible() {
        return this.state.selectedStep.id !== this.steps[0].id;
    }

    // Actions

    changeQuantity(ticketId, increase) {
        const ticket = this.selfOrder.models["event.event.ticket"].get(ticketId);
        const event = this.selfOrder.models["event.event"].get(ticket?.event_id?.id);
        if (!ticket || !event) {
            return;
        }

        const key = String(ticketId);
        const currentQty = Number(this.state.ticketQuantities[key] || 0);
        let newQty = increase ? currentQty + 1 : currentQty - 1;
        if (newQty < 0) {
            newQty = 0;
        }

        const totalSelectedOther = Object.entries(this.state.ticketQuantities).reduce(
            (sum, [tId, qty]) => sum + (Number(tId) === ticketId ? 0 : Number(qty || 0)),
            0
        );
        const perTicketLimit =
            ticket.seats_max === 0 && ticket.seats_available === 0
                ? Number.MAX_SAFE_INTEGER
                : Number(ticket.seats_available || 0);

        if (increase && newQty > perTicketLimit) {
            this.notification.add(
                perTicketLimit === 0
                    ? "No seats available for this ticket"
                    : `Only ${perTicketLimit} seat${
                          perTicketLimit > 1 ? "s" : ""
                      } available for this ticket`,
                { type: "danger" }
            );
            return;
        }

        const totalTicketSeats = event.event_ticket_ids.some(
            (t) => t.seats_max === 0 && t.seats_available === 0
        )
            ? Number.MAX_SAFE_INTEGER
            : event.event_ticket_ids.reduce((sum, t) => sum + Number(t.seats_available || 0), 0);

        const eventLimit = event.seats_limited
            ? Math.min(Number(event.seats_available || 0), totalTicketSeats)
            : totalTicketSeats;

        const remainingForThisTicket = Math.max(0, eventLimit - totalSelectedOther);

        if (increase && newQty > remainingForThisTicket) {
            this.notification.add(
                remainingForThisTicket === 0
                    ? "No seats available for this event"
                    : `Only ${remainingForThisTicket} seat${
                          remainingForThisTicket > 1 ? "s" : ""
                      } left for this event`,
                { type: "danger" }
            );
            return;
        }
        if (newQty > 0) {
            this.state.ticketQuantities[key] = newQty;
        } else {
            delete this.state.ticketQuantities[key];
        }
        this.state.totalPrice = this.eventTickets.reduce(
            (sum, t) =>
                sum + Number(t.price || 0) * Number(this.state.ticketQuantities[String(t.id)] || 0),
            0
        );
    }

    onStepClicked(step) {
        if (this.steps[step].id === "ticket" && !this.isNextEnabled()) {
            return;
        }
        if (this.steps[step].id === "info" && !this.isNextEnabled()) {
            return;
        }
        this.state.selectedStep = this.steps[step];
    }

    updateTicketDetail(ticketId, index, questionId, title, value) {
        const key = `${ticketId}_${index}`;
        this.state.ticketDetails = {
            ...this.state.ticketDetails,
            [key]: {
                ...(this.state.ticketDetails[key] || {}),
                [questionId]: { title, value },
            },
        };
    }

    selectSlot(slotId) {
        this.state.selectedSlot = slotId;
    }

    async addToCart() {
        if (!this.validateAnswers()) {
            return this.notification.add("Please fill in all required fields", { type: "danger" });
        }
        const event = this.props.eventTemplate;
        if (!event) {
            return;
        }

        const tickets = event.event_ticket_ids.filter(
            (ticket) => ticket.product_id && ticket.product_id.service_tracking === "event"
        );

        for (const [ticketId, qty] of Object.entries(this.state.ticketQuantities)) {
            if (!qty || qty <= 0) {
                continue;
            }

            const ticket = tickets.find((t) => t.id === parseInt(ticketId));
            if (!ticket || !ticket.product_id) {
                continue;
            }

            const line = await this.selfOrder.addToCart(
                ticket.product_id.product_tmpl_id,
                qty,
                "",
                {},
                {
                    event_price: ticket.price,
                    event_ticket_id: ticket.id,
                }
            );

            for (let i = 1; i <= qty; i++) {
                const detailKey = `${ticket.id}_${i}`;
                const ticketData = this.state.ticketDetails[detailKey] || {};

                const userData = {};
                for (const [questionId, { value }] of Object.entries(ticketData)) {
                    const question = this.selfOrder.models["event.question"].get(
                        parseInt(questionId)
                    );
                    if (!question) {
                        continue;
                    }
                    if (question.question_type === "email") {
                        userData.email = value;
                    } else if (question.question_type === "phone") {
                        userData.phone = value;
                    } else if (question.question_type === "name") {
                        userData.name = value;
                    } else if (question.question_type === "company") {
                        userData.company = value;
                    }
                }

                const { simpleChoice, textAnswer } = Object.entries(ticketData).reduce(
                    (acc, [questionId, { value }]) => {
                        const question = this.selfOrder.models["event.question"].get(
                            parseInt(questionId)
                        );
                        if (!question) {
                            return acc;
                        }

                        if (
                            question.question_type === "simple_choice" &&
                            this.selfOrder.models["event.question.answer"].get(parseInt(value))
                        ) {
                            acc.simpleChoice[questionId] = value;
                        } else if (value) {
                            acc.textAnswer[questionId] = value;
                        }
                        return acc;
                    },
                    { simpleChoice: {}, textAnswer: {} }
                );

                await this.selfOrder.models["event.registration"].create({
                    ...userData,
                    event_id: event.id,
                    event_ticket_id: ticket,
                    event_slot_id: event.is_multi_slots ? this.state.selectedSlot : null,
                    pos_order_line_id: line,
                    partner_id: this.selfOrder.currentOrder.partner_id,
                    registration_answer_ids: Object.entries(textAnswer).map(
                        ([questionId, answer]) => [
                            "create",
                            {
                                question_id: this.selfOrder.models["event.question"].get(
                                    parseInt(questionId)
                                ),
                                value_text_box: answer,
                            },
                        ]
                    ),
                    registration_answer_choice_ids: Object.entries(simpleChoice).map(
                        ([questionId, answer]) => [
                            "create",
                            {
                                question_id: this.selfOrder.models["event.question"].get(
                                    parseInt(questionId)
                                ),
                                value_answer_id: this.selfOrder.models["event.question.answer"].get(
                                    parseInt(answer)
                                ),
                            },
                        ]
                    ),
                });
            }
        }

        this.goBack();
    }

    next() {
        if (this.state.selectedStep.id === "slot" && this.isNextEnabled()) {
            this.state.selectedStep = this.steps[this.steps.length - 2];
        }
        if (this.state.selectedStep.id === "ticket" && this.isNextEnabled()) {
            this.state.selectedStep = this.steps[this.steps.length - 1];
        }
    }

    back() {
        if (this.state.selectedStep.id === "info") {
            this.state.selectedStep = this.steps[0];
        } else {
            this.goBack();
        }
    }

    goBack() {
        this.router.navigate("product_list");
    }
}
