from odoo import Command
from odoo.tests import tagged
from odoo.tests.common import TransactionCase


@tagged('post_install', '-at_install')
class TestKpiProvider(TransactionCase):

    def assertKpiSummary(self, actual, identifier_to_check, expected):
        """
        - Check there aren't any duplicated keys in the results
        - Compare the resulting dict for id starting with `identifier_to_check`
        """
        expected_dict = {x['id']: x for x in expected}
        assert len(expected_dict) == len(expected), "Duplicated id in expected"

        actual = [x for x in actual if x['id'].startswith(identifier_to_check)]
        actual_dict = {x['id']: x for x in actual}
        self.assertEqual(len(actual_dict), len(actual), f"Duplicated id in {actual=}")

        self.assertDictEqual(actual_dict, expected_dict)

    def test_kpi_summary(self):
        """
        - Ensure nothing gets reported when there anything to report
        - all <account.move> in draft should be reported
        - Posting one <account.move> should reduce the number reported
        - Posting all <account.move> of move_type should remove that move_type reporting
        """
        self.assertKpiSummary(self.env['kpi.provider'].get_kpi_summary(), '', [])

        company_id = self.ref('base.main_company')
        account_id = self.env['account.account'].search([('company_ids', '=', company_id)], limit=1)
        base_move = {
            'company_id': company_id,
            'line_ids': [Command.create({'account_id': account_id.id, 'quantity': 15, 'price_unit': 10})],
        }
        all_moves = self.env['account.move'].create(
            [{**base_move, 'move_type': 'entry'}] * 2 +
            [{**base_move, 'move_type': 'out_invoice'}] * 3 +
            [{**base_move, 'move_type': 'out_refund'}] * 4 +
            [{**base_move, 'move_type': 'in_invoice'}] * 5 +
            [{**base_move, 'move_type': 'in_refund'}] * 6 +
            [{**base_move, 'move_type': 'out_receipt'}] * 7 +
            [{**base_move, 'move_type': 'in_receipt'}] * 8
        )
        self.assertKpiSummary(self.env['kpi.provider'].get_kpi_summary(), 'account_move_type.', [
            {'id': 'account_move_type.entry', 'name': 'Journal Entry', 'type': 'integer', 'value': 2},
            {'id': 'account_move_type.out_invoice', 'name': 'Customer Invoice', 'type': 'integer', 'value': 3},
            {'id': 'account_move_type.out_refund', 'name': 'Customer Credit Note', 'type': 'integer', 'value': 4},
            {'id': 'account_move_type.in_invoice', 'name': 'Vendor Bill', 'type': 'integer', 'value': 5},
            {'id': 'account_move_type.in_refund', 'name': 'Vendor Credit Note', 'type': 'integer', 'value': 6},
            {'id': 'account_move_type.out_receipt', 'name': 'Sales Receipt', 'type': 'integer', 'value': 7},
            {'id': 'account_move_type.in_receipt', 'name': 'Purchase Receipt', 'type': 'integer', 'value': 8},
        ])

        all_moves[0].action_post()
        self.assertKpiSummary(self.env['kpi.provider'].get_kpi_summary(), 'account_move_type.', [
            {'id': 'account_move_type.entry', 'name': 'Journal Entry', 'type': 'integer', 'value': 1},
            {'id': 'account_move_type.out_invoice', 'name': 'Customer Invoice', 'type': 'integer', 'value': 3},
            {'id': 'account_move_type.out_refund', 'name': 'Customer Credit Note', 'type': 'integer', 'value': 4},
            {'id': 'account_move_type.in_invoice', 'name': 'Vendor Bill', 'type': 'integer', 'value': 5},
            {'id': 'account_move_type.in_refund', 'name': 'Vendor Credit Note', 'type': 'integer', 'value': 6},
            {'id': 'account_move_type.out_receipt', 'name': 'Sales Receipt', 'type': 'integer', 'value': 7},
            {'id': 'account_move_type.in_receipt', 'name': 'Purchase Receipt', 'type': 'integer', 'value': 8},
        ])

        all_moves[1].action_post()
        self.assertKpiSummary(self.env['kpi.provider'].get_kpi_summary(), 'account_move_type.', [
            {'id': 'account_move_type.out_invoice', 'name': 'Customer Invoice', 'type': 'integer', 'value': 3},
            {'id': 'account_move_type.out_refund', 'name': 'Customer Credit Note', 'type': 'integer', 'value': 4},
            {'id': 'account_move_type.in_invoice', 'name': 'Vendor Bill', 'type': 'integer', 'value': 5},
            {'id': 'account_move_type.in_refund', 'name': 'Vendor Credit Note', 'type': 'integer', 'value': 6},
            {'id': 'account_move_type.out_receipt', 'name': 'Sales Receipt', 'type': 'integer', 'value': 7},
            {'id': 'account_move_type.in_receipt', 'name': 'Purchase Receipt', 'type': 'integer', 'value': 8},
        ])
