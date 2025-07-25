# -*- coding: utf-8 -*-

from odoo import Command
from odoo.tests import tagged
from odoo.tests.common import HttpCase
from odoo import fields
from odoo.addons.project.tests.test_project_sharing import TestProjectSharingCommon

@tagged('post_install', '-at_install')
class TestPortalTimesheet(TestProjectSharingCommon, HttpCase):

    def test_ensure_fields_view_get_access(self):
        """ Ensure that the method _fields_view_get is accessible without
            raising an error for all portal users
        """
        # A portal collaborator is added to a project to enable the rule analytic.account.analytic.line.timesheet.portal.user
        self.project_portal.write({
            'collaborator_ids': [
                Command.create({'partner_id': self.user_portal.partner_id.id}),
            ],
        })
        for view in ['form', 'list']:
            # Ensure that uom.uom records are not present in cache
            self.env.invalidate_all()
            # Should not raise any access error
            self.env['account.analytic.line'].with_user(self.user_portal).get_view(view_type=view)

    def test_action_view_subtask_timesheet(self):
        """ Ensure that the action view_subtask_timesheet is accessible without
            raising an error for all portal users
        """
        # A portal collaborator is added to a project to enable the rule analytic.account.analytic.line.timesheet.portal.user
        self.project_portal.write({
            'collaborator_ids': [
                Command.create({'partner_id': self.user_portal.partner_id.id}),
            ],
        })
        action = self.task_portal.action_view_subtask_timesheet()
        tree_view_id = form_view_id = kanban_view_id = False
        for view_id, view_type in action['views']:
            if view_type == 'list':
                tree_view_id = view_id
            elif view_type == 'form':
                form_view_id = view_id
            elif view_type == 'kanban':
                kanban_view_id = view_id

        action = self.task_portal.with_user(self.user_portal).action_view_subtask_timesheet()
        portal_tree_view_id = self.env['ir.model.data']._xmlid_to_res_id('hr_timesheet.hr_timesheet_line_portal_tree')
        portal_form_view_id = self.env['ir.model.data']._xmlid_to_res_id('hr_timesheet.timesheet_view_form_portal_user')
        portal_kanban_view_id = self.env['ir.model.data']._xmlid_to_res_id('hr_timesheet.view_kanban_account_analytic_line_portal_user')
        if portal_tree_view_id and portal_form_view_id and portal_kanban_view_id:
            # no need to check that if the views are not installed or already removed
            for view_id, view_type in action['views']:
                if view_type == 'list':
                    self.assertEqual(view_id, portal_tree_view_id)
                elif view_type == 'form':
                    self.assertEqual(view_id, portal_form_view_id)
                elif view_type == 'kanban':
                    self.assertEqual(view_id, portal_kanban_view_id)

            self.env['ir.ui.view'].browse([portal_tree_view_id, portal_form_view_id, portal_kanban_view_id]).unlink()

        action = self.task_portal.with_user(self.user_portal).action_view_subtask_timesheet()
        for view_id, view_type in action['views']:
            if view_type == 'list':
                self.assertEqual(view_id, tree_view_id)
            elif view_type == 'form':
                self.assertEqual(view_id, form_view_id)
            elif view_type == 'kanban':
                self.assertEqual(view_id, kanban_view_id)

    def test_timesheet_multi_company_access(self):
        """ Ensure a user with access to multiple companies can view
          timesheets linked to sales orders across companies.
        """
        # Skip if required modules are not installed
        if (self.env['ir.module.module'].search([('name', '=', 'sale_management')]).state == 'uninstalled'
            and self.env['ir.module.module'].search([('name', '=', 'website')]).state == 'uninstalled'):
            self.skipTest("This test won't work if sale and website are not installed")

        company_a = self.env.company
        company_b = self.env['res.company'].search([('id', '=', 3)])   # BE Company CoA

        self.user_projectuser.write({
            'company_ids': [Command.set([company_a.id, company_b.id])],
            'company_id': company_a.id,
            'groups_id': [Command.set([self.env.ref('hr_timesheet.group_hr_timesheet_user').id])],
        })

        service_product = self.env['product.product'].create({
            'name': 'Consulting Service (Timesheets)',
            'type': 'service',
            'service_tracking': 'task_in_project',
            'service_policy': 'delivered_timesheet',
            'uom_id': self.env.ref('uom.product_uom_hour').id,
            'uom_po_id': self.env.ref('uom.product_uom_hour').id,
        })

        employee = self.env['hr.employee'].create({
            'name': "Portal Employee",
            'user_id': self.user_projectuser.id,
            'company_id': company_a.id,
        })

        sale_order = self.env['sale.order'].create({
            'partner_id': self.partner_1.id,
            'company_id': company_a.id,
            'order_line': [Command.create({
                'product_id': service_product.id,
                'product_uom_qty': 1,
                'price_unit': 100,
            })],
        })

        sale_order.action_confirm()
        sale_order.order_line.task_id.project_id.message_subscribe([self.user_projectuser.partner_id.id])

        self.env['account.analytic.line'].create({
            'name': 'Consulting Service',
            'user_id': self.user_projectuser.id,
            'employee_id': employee.id,
            'task_id': sale_order.order_line.task_id.id,
            'unit_amount': 5.0,
            'date': fields.Date.today(),
            'company_id': company_a.id,
            'so_line': sale_order.order_line[0].id,
        })

        website = self.env['website'].browse(1)
        website.company_id = company_b

        self.authenticate(self.user_projectuser.login, self.user_projectuser.login)
        response = self.url_open(f'/my/timesheets?search_in=so&search={sale_order.name}')

        self.assertEqual(response.status_code, 200)
        self.assertIn('Consulting Service', response.text)
        self.assertIn(sale_order.name, response.text)
