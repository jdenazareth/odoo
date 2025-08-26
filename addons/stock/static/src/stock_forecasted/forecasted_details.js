import { formatFloat } from "@web/views/fields/formatters";
import { useService } from "@web/core/utils/hooks";
import { Component } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";

export class ForecastedDetails extends Component {
    static template = "stock.ForecastedDetails";
    static props = { docs: Object, openView: Function, reloadReport: Function };

    setup() {
        this.orm = useService("orm");
        this.OnHandPerProduct = {};

        this._prepareLines();
        this._prepareOnHandData();
        this._mergeLines();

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

    _prepareLines(){
        if (this.multipleProducts) {
            this.props.docs.lines.sort((a, b) => (a.product.id || 0) - (b.product.id || 0));
        }
    }

    _prepareOnHandData(){
        let lines = this.lines;
        this.onHandCondition = lines.length && !lines.some((line) => line.document_in || line.replenishment_filled);

        this.OnHandPerProduct = {};
        for (const line of lines) {
            if (!line.document_in && !line.in_transit && line.replenishment_filled && line.document_out) {
                const productId = line.product.id;
                if (!this.OnHandPerProduct[productId]) {
                    this.OnHandPerProduct[productId] = [];
                }
                this.OnHandPerProduct[productId].push(line);
            }
        }

        this.OnHandTotalQty = Object.fromEntries(
            Object.entries(this.OnHandPerProduct).map(([id, lines]) => [
                id,
                lines.reduce((sum, line) => sum + line.quantity, 0),
            ])
        );
        this.FreeOnHandTotalQty = Object.fromEntries(
            Object.entries(this.OnHandPerProduct).map(([id, lines]) => [
                id,
                lines.reduce((sum, line) => sum + (line.reservation ? 0 : line.quantity), 0),
            ])
        );
    }

    _mergeLines(){
        let lines = this.lines;
        this.mergesLinesData = {};
        let j = 0;
        for(let i = 0; i < lines.length-1; i++){
            const index = i-j;
            const line = lines[index];
            const nextLine = lines[i + 1];
            const OnHand = this.OnHandPerProduct[line.product.id] || [];
            if (line.product.id != nextLine.product.id || !((line.document_in && nextLine.document_in && line.document_in.id === nextLine.document_in.id && line.document_in._name === nextLine.document_in._name) || (OnHand.includes(line) && OnHand.includes(nextLine)))) {
                j = 0;
                continue;
            }
            this.mergesLinesData[index] = this.mergesLinesData[index] || {
                rowcount: 1,
                tot_qty: line.quantity,
            };
            this.mergesLinesData[index].rowcount += 1;
            this.mergesLinesData[index].tot_qty += nextLine.quantity;
            j++;
        }
    }

    displayReserve(line){
        let isOnHandSplittedLine = this.OnHandPerProduct[line.product.id] && !this.isOnHand(this.line_index) && this.OnHandPerProduct[line.product.id].some(l => this.sameDocumentOut(l, line))
        return this.props.docs.user_can_edit_pickings && !line.in_transit && this.canReserveOperation(line) && !line.document_in && !isOnHandSplittedLine;
    }

    canReserveOperation(line){
        return line.move_out?.picking_id;
    }

    futureVirtualAvailable(line) {
        const product = this.props.docs.product[line.product.id]
        return product.virtual_available + product.qty.in - product.qty.out;
    }

    sameDocumentOut(line1, line2){
        return line1.document_out && line2.document_out && line1.document_out.id == line2.document_out.id && line1.document_out._name == line2.document_out._name;
    }

    isOnHand(line_index){
        const line = this.lines[line_index];
        return this.OnHandPerProduct[line.product.id] && this.OnHandPerProduct[line.product.id].hasOwnProperty(line_index)
    }

    get lines() {
        return this.props.docs.lines;
    }

    get freeStockLabel() {
        return _t('Free Stock');
    }

    get multipleProducts() {
        return this.props.docs.multiple_product;
    }

    classForLine(line) {
        const greyBackground = !line.document_in && !line.reservation &&
            (!line.in_transit && line.replenishment_filled && !line.document_out && !line.removal_date)
            ||
            (line.in_transit && !line.move_out);
        return greyBackground ? 'bg-200' : '';
    }
}
