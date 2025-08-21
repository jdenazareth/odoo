import { formatFloat } from "@web/views/fields/formatters";
import { useService } from "@web/core/utils/hooks";
import { Component } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";

export class ForecastedDetails extends Component {
    static template = "stock.ForecastedDetails";
    static props = { docs: Object, openView: Function, reloadReport: Function };

    setup() {
        this.orm = useService("orm");

        if (this.multipleProducts) {
            this.props.docs.lines.sort((a, b) => (a.product.id || 0) - (b.product.id || 0));
        }
        let lines = this.props.docs.lines;
        this.onHandCondition = lines.length && !lines.some((line) => line.document_in || line.replenishment_filled);
        // TODO : Extract following as a method
        // TO Clean, Extend & Simplify : write directly on the line : rowspan = x, skip = true, tot_qty = y, ...

        this.splittedIncomingLines = {};
        // this.reservedOnHand = lines.filter(line => !line.document_in && !line.in_transit && line.replenishment_filled && line.document_out);
        // Group reservedOnHand lines per product
        this.reservedOnHandPerProduct = {};
        for (const line of lines) {
            if (!line.document_in && !line.in_transit && line.replenishment_filled && line.document_out) {
                const productId = line.product.id;
                if (!this.reservedOnHandPerProduct[productId]) {
                    this.reservedOnHandPerProduct[productId] = [];
                }
                this.reservedOnHandPerProduct[productId].push(line);
            }
        }

        // Calculate total quantity per product using reservedOnHandPerProduct
        this.reservedOnHandTotalQty = Object.fromEntries(
            Object.entries(this.reservedOnHandPerProduct).map(([id, lines]) => [
                id,
                lines.reduce((sum, line) => sum + line.quantity, 0),
            ])
        );

        let j = 0;
        for(let i = 0; i < lines.length-1; i++){
            const index = i-j;
            const line = lines[index];
            const nextLine = lines[i + 1];
            const reservedOnHand = this.reservedOnHandPerProduct[line.product.id] || [];
            // this.splittedIncomingLines[i]= {tot_qty: (-i-1)*1000};
            if (line.product.id != nextLine.product.id || !((line.document_in && nextLine.document_in && line.document_in.id === nextLine.document_in.id && line.document_in._name === nextLine.document_in._name) || (reservedOnHand.includes(line) && reservedOnHand.includes(nextLine)))) {
                j = 0;
                continue;
            }
            this.splittedIncomingLines[index] = this.splittedIncomingLines[index] || {
                rowcount: 1,
                tot_qty: line.quantity,
            };
            this.splittedIncomingLines[index].rowcount += 1;
            this.splittedIncomingLines[index].tot_qty += nextLine.quantity;
            j++;
        }
        this._formatFloat = (num) => {
            return formatFloat(num, { digits: this.props.docs.precision });
        };
    }

    async _reserve(move_id){
        await this.orm.call(
            'stock.forecasted_product_product',
            'action_reserve_linked_picks',
            [move_id],
        );
        this.props.reloadReport();
    }

    async _unreserve(move_id){
        await this.orm.call(
            'stock.forecasted_product_product',
            'action_unreserve_linked_picks',
            [move_id],
        );
        this.props.reloadReport();
    }

    async _onClickChangePriority(modelName, record) {
        const value = record.priority == "0" ? "1" : "0";

        await this.orm.call(modelName, "write", [[record.id], { priority: value }]);
        this.props.reloadReport();
    }

    displayReserve(line){
        return this.props.docs.user_can_edit_pickings && !line.in_transit && this.canReserveOperation(line) && !line.document_in;
    }

    canReserveOperation(line){
        return line.move_out?.picking_id;
    }

    get multipleProducts() {
        return this.props.docs.multiple_product;
    }

    futureVirtualAvailable(line) {
        const product = this.props.docs.product[line.product.id]
        return product.virtual_available + product.qty.in - product.qty.out;
    }

    get freeStockLabel() {
        return _t('Free Stock');
    }

    classForLine(line) {
        const greyBackground = !line.document_in && !line.reservation &&
            (!line.in_transit && line.replenishment_filled && !line.document_out && !line.removal_date)
            ||
            (line.in_transit && !line.move_out);
        return greyBackground ? 'bg-200' : '';
    }
}
