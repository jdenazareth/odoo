from odoo import api, fields, models


class ProjectProject(models.Model):
    _inherit = 'project.project'

    lead_id = fields.Many2one('crm.lead', index=True, export_string_translation=False)

    def _log_success_create_project_from_lead(self, project):
        """Log the creation of a project linked to a lead."""
        self.ensure_one()
        self.lead_id.message_post_with_source(
            'crm_project.project_creation',
            render_values={'created_record': self, 'message': self.env._('Project created')},
            subtype_xmlid='mail.mt_note',
            message_type='notification',
        )

    @api.model_create_multi
    def create(self, vals_list):
        projects = super().create(vals_list)
        if self.env.context.get('create_project_from_lead'):
            for project in projects:
                if not project.lead_id:
                    continue
                project._log_success_create_project_from_lead()
        return projects

    def success_notification_create_project_from_lead(self):
        """Show a success notification popup when a project is created from a lead."""
        self.ensure_one()
        return {
            'type': 'ir.actions.client',
            'tag': 'display_notification',
            'params': {
                'type': 'success',
                'message': self.env._('Project Created'),
                'next': {'type': 'ir.actions.act_window_close'},
            },
        }
