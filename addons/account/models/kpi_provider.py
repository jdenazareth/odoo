from odoo import api, models


class KpiProvider(models.AbstractModel):
    _inherit = 'kpi.provider'

    @api.model
    def get_kpi_summary(self):
        ret = super().get_kpi_summary()

        AccountMove = self.env['account.move']
        grouped_draft_moves = AccountMove._read_group([('state', '=', 'draft')], ['move_type'], ['move_type'])

        FieldsSelection = self.env['ir.model.fields.selection'].with_context(lang=self.env.user.lang)
        move_type_names = {x.value: x.name for x in FieldsSelection.search([
            ('field_id.model', '=', AccountMove._name),
            ('field_id.name', '=', 'move_type'),
        ])}

        ret.extend({
            'id': f'account_move_type.{group["move_type"]}',
            'name': move_type_names[group['move_type']],
            'type': 'integer',
            'value': group['move_type_count'],
        } for group in grouped_draft_moves)

        return ret
