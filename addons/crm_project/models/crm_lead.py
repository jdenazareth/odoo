from odoo import api, fields, models


class CrmLead(models.Model):
    _inherit = 'crm.lead'

    project_ids = fields.One2many('project.project', inverse_name='lead_id', export_string_translation=False)
    project_count = fields.Integer(compute='_compute_project_count', export_string_translation=False)

    @api.depends('project_ids')
    def _compute_project_count(self):
        project_count_per_lead = dict(
            self.env['project.project']._read_group(
                domain=[('lead_id', 'in', self.ids)],
                groupby=['lead_id'],
                aggregates=['__count'],
            )
        )

        for lead in self:
            lead.project_count = project_count_per_lead.get(lead, 0)

    def _get_project_create_from_lead_context(self):
        """Return the context for creating a project from a lead."""
        self.ensure_one()
        return dict(
            default_company_id=self.company_id.id,
            default_lead_id=self.id,
            default_partner_id=self.partner_id.id,
            default_allow_billable=True,
            create_project_from_lead=True,
        )

    def action_create_project_from_lead(self):
        return {
            **self.env["ir.actions.actions"]._for_xml_id("project.open_create_project"),
            'context': self._get_project_create_from_lead_context(),
        }

    def open_linked_projects(self):
        self.ensure_one()

        action = {
            **self.env['ir.actions.actions']._for_xml_id('project.open_view_project_all'),
            'name': self.env._('Lead Projects'),
            'domain': [('id', 'in', self.project_ids.ids)],
            'context': self._get_project_create_from_lead_context(),
        }
        if self.project_count == 1:
            action.update({
                'view_mode': 'form',
                'res_id': self.project_ids.id,
            })
        return action
