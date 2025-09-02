import { PosPreset } from "@point_of_sale/app/models/pos_preset";
import { _t } from "@web/core/l10n/translation";
import { patch } from "@web/core/utils/patch";

const { DateTime } = luxon;

patch(PosPreset.prototype, {
    get needsEmail() {
        return this.mail_template_id !== undefined;
    },

    slotPrefix(dateObj) {
        const today = DateTime.now().startOf("day");
        const diffDays = Math.floor(dateObj.startOf("day").diff(today, "days").days);

        if (diffDays === 0) {
            return _t("Today");
        } else if (diffDays === 1) {
            return _t("Tomorrow");
        }
        return "";
    },

    formatDate(dateObj) {
        const day = dateObj.toFormat("d");
        const month = dateObj.toFormat("MMM");
        const prefix = this.slotPrefix(dateObj);
        if (prefix) {
            return `${prefix} (${month} ${day})`;
        }
        return `${month} ${day}`;
    },
});
