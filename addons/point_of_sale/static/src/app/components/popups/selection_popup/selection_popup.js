import { _t } from "@web/core/l10n/translation";
import { Component, useState } from "@odoo/owl";
import { Dialog } from "@web/core/dialog/dialog";

/**
 * Value of the `item` key of the selected element in the Selection
 * Array is the payload of this popup.
 *
 * @param {Object} props
 * @param {String} [props.title='Select']
 * @param {Function} props.getPayload
 * @param {Function} props.close
 * @param {String} [props.size='lg']
 * @param {Number} [props.visibleOptions=0]
 * @param {Array<Selection>} [props.list=[]]
 *      Selection {
 *          id: integer,
 *          label: string,
 *          subtitle?: string,
 *          isSelected: boolean,
 *          item: any,
 *      }
 */
export class SelectionPopup extends Component {
    static template = "point_of_sale.SelectionPopup";
    static components = { Dialog };
    static props = {
        title: { type: String, optional: true },
        list: { type: Array, optional: true },
        getPayload: Function,
        close: Function,
        size: { type: String, optional: true },
        visibleOptions: { type: Number, optional: true },
    };
    static defaultProps = {
        title: _t("Select"),
        list: [],
        size: "lg",
        visibleOptions: 0, // Zero means show everything
    };
    get displayableOptions() {
        return this.state.visibleOptions
            ? this.props.list.slice(0, this.state.visibleOptions)
            : this.props.list;
    }
    setup() {
        this.state = useState({
            selectedId: this.props.list.find((item) => item.isSelected),
            visibleOptions: this.props.visibleOptions,
        });
    }
    selectItem(itemId) {
        this.state.selectedId = itemId;
        this.confirm();
    }
    computePayload() {
        const selected = this.props.list.find((item) => this.state.selectedId === item.id);
        return selected && selected.item;
    }
    confirm() {
        this.props.getPayload(this.computePayload());
        this.props.close();
    }
}
