from odoo import api, fields, models, _
from odoo.exceptions import ValidationError


class PosCourse(models.Model):
    _name = 'pos.course'
    _description = 'POS Course'
    _inherit = ['pos.load.mixin']
    _order = 'sequence'

    def _default_sequence(self):
        return (self.search([], order="sequence desc", limit=1).sequence or 0) + 1

    name = fields.Char(string="Course Name", required=True)
    sequence = fields.Integer(string="Sequence", default=_default_sequence)
    category_ids = fields.Many2many('pos.category', string="Pos Category", required=True)

    _name_unique = models.Constraint(
        'unique (name)',
        'A course with this name already exists',
    )

    @api.constrains('category_ids')
    def _check_unique_category(self):
        for course in self:
            if not course.category_ids:
                continue

            duplicate_course = self.search([
                ('id', '!=', course.id),
                ('category_ids', 'in', course.category_ids.ids),
            ])

            if duplicate_course and duplicate_course.exists():
                conflicting_categories = course.category_ids & duplicate_course.category_ids

                raise ValidationError(_(
                    "Category '%(category)s' is already assigned to course '%(course)s'.",
                    category=", ".join(conflicting_categories.mapped("name")),
                    course=duplicate_course.name,
                ))

    @api.model
    def _load_pos_data_domain(self, data, config):
        available_categ_ids = config.iface_available_categ_ids.ids if config.iface_available_categ_ids else []
        return [('category_ids', 'in', available_categ_ids)] if available_categ_ids else []

    @api.model
    def _load_pos_data_fields(self, config):
        return ['name', 'sequence', 'category_ids']
