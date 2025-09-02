import { formatFloat } from "@web/views/fields/formatters";
import { useService } from "@web/core/utils/hooks";
import { Component } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";

export class ForecastedDetails extends Component {
    static template = "stock.ForecastedDetails";
    static props = { docs: Object, openView: Function, reloadReport: Function };

    setup() {
        this.orm = useService("orm");
        this.groupingRules = [];
        this._setGroupingRules()
        this._groupLinesByKey();
        this._prepareLines();
        this._prepareData();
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

    _setGroupingRules() {
        this.LinesPerProduct = [];
        this.OnHandLinesPerProduct = [];
        this.FreeStockLinesPerProduct = [];
        this.groupingRules.push(
            {
                key: (line) => line.product.id,
                condition: () => true,
                target: this.LinesPerProduct,
            },
            {
                key: (line) => line.product.id,
                condition: this._onHandCondition.bind(this),
                target: this.OnHandLinesPerProduct,
            },
            {
                key: (line) => line.product.id,
                condition: (line) => this._freeStockCondition(line) && line?.removal_date !== -1,
                target: this.FreeStockLinesPerProduct,
            },
        );
    }

    _onHandCondition(line){
        return !line.document_in && !line.in_transit && line.replenishment_filled && line.document_out;
    }

    _freeStockCondition(line){
        return !line.document_in && !line.in_transit && line.replenishment_filled && !line.document_out;
    }

    _groupLinesByKey(){
        const lines = this.props.docs.lines;
        for (const line of lines) {
            for (const rule of this.groupingRules) {
                if (rule.condition(line)) {
                    const groupKey = rule.key(line);
                    (rule.target[groupKey] ??= []).push(line);
                }
            }
        }
    }

    _prepareLines(){
        if (this.multipleProducts) {
            this.props.docs.lines.sort((a, b) => (a.product.id || 0) - (b.product.id || 0));
        }
    }

    _prepareData(){
        let lines = this.lines;
        this.onHandCondition = lines.length && !lines.some((line) => line.document_in || line.replenishment_filled);

        this.OnHandTotalQty = Object.fromEntries(
            Object.entries(this.OnHandLinesPerProduct).map(([id, lines]) => [
                id,
                lines.reduce((sum, line) => sum + line.quantity, 0),
            ])
        );
        this.AvailableOnHandTotalQty = Object.fromEntries(
            Object.entries(this.OnHandLinesPerProduct).map(([id, lines]) => [
                id,
                lines.reduce((sum, line) => sum + (line.reservation ? 0 : line.quantity), 0),
            ])
        );
        for (const productId of this.productIds){
            if (!(productId in this.FreeStockLinesPerProduct) || !(productId in this.LinesPerProduct)){
                continue;
            }
            const lines = this.FreeStockLinesPerProduct[productId]
            if (this.LinesPerProduct[productId].length > 1 && lines.length == 1 && lines[0]?.quantity === 0 ){
                const removeIndex = this.lines.indexOf(lines[0]);
                this.lines.splice(removeIndex,1);
            }
        }
    }

    _mergeLines(){
        let lines = this.lines;
        this.mergesLinesData = {};
        let j = 0;
        for(let i = 0; i < lines.length-1; i++){
            const index = i-j;
            const line = lines[index];
            const nextLine = lines[i + 1];
            if (line.product.id != nextLine.product.id || !this._sameLineRule(line, nextLine)) {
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

    _sameLineRule(line, nextLine){
        const OnHand = this.OnHandLinesPerProduct[line.product.id] || [];
        return  this.sameDocumentIn(line, nextLine) || (OnHand.includes(line) && OnHand.includes(nextLine))
    }

    displayReserve(line){
        let isOnHandSplittedLine = this.OnHandLinesPerProduct[line.product.id] && !this.isOnHand(this.line_index) && this.OnHandLinesPerProduct[line.product.id].some(l => this.sameDocumentOut(l, line))
        return this.props.docs.user_can_edit_pickings && !line.in_transit && this.canReserveOperation(line) && !line.document_in && !isOnHandSplittedLine;
    }

    canReserveOperation(line){
        return line.move_out?.picking_id;
    }

    futureVirtualAvailable(line) {
        const product = this.props.docs.product[line.product.id]
        return product.virtual_available + product.qty.in - product.qty.out;
    }

    sameDocumentIn(line1, line2){
        return this._sameDocument(line1, line2, 'document_in');
    }

    sameDocumentOut(line1, line2){
        return this._sameDocument(line1, line2, 'document_out');
    }

    _sameDocument(line1, line2, docField) {
        return (
            line1[docField] && line2[docField] &&
            line1[docField].id === line2[docField].id &&
            line1[docField]._name === line2[docField]._name
        );
    }

    isOnHand(line_index){
        const line = this.lines[line_index];
        return this.OnHandLinesPerProduct[line.product.id] && this.OnHandLinesPerProduct[line.product.id].includes(this.lines[line_index]);
    }

    get freeStockLabel() {
        return _t('Free Stock');
    }

    get lines() {
        return this.props.docs.lines;
    }

    get multipleProducts() {
        return this.props.docs.multiple_product;
    }

    get productIds(){
        return Object.keys(this.props.docs.product).map(Number);
    }
}
