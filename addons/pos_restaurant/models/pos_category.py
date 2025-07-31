from odoo import fields, models


class PosCategory(models.Model):
    _inherit = 'pos.category'

    course_id = fields.Many2one(
        'pos.course',
        string="Course",
        compute='_compute_linked_course',
        inverse='_inverse_linked_course'
    )

    def _compute_linked_course(self):
        """Compute the linked course based on category_ids relation in pos.course."""
        new_categories = self.filtered(lambda c: not c.id)
        new_categories.course_id = False

        existing_categories = self - new_categories
        if not existing_categories or not existing_categories.exists():
            return

        for category in existing_categories:
            course = self.env['pos.course'].search([
                ('category_ids', 'in', [category.id])
            ], limit=1)
            category.course_id = course.id if course else False

    def _inverse_linked_course(self):
        """Inverse the linked course based on category_ids relation in pos.course."""
        all_courses = self.env['pos.course'].search([
            ('category_ids', 'in', self.ids)
        ])

        categories_with_course = self.filtered(lambda c: c.course_id)
        for category in categories_with_course:
            old_courses = all_courses.filtered(
                lambda c: category in c.category_ids and c != category.course_id
            )

            old_courses.write({'category_ids': [(3, category.id)]})

            category.course_id.write({'category_ids': [(4, category.id)]})

        categories_without_course = self - categories_with_course
        for category in categories_without_course:
            courses_with_category = all_courses.filtered(
                lambda c: category in c.category_ids
            )

            courses_with_category.write({'category_ids': [(3, category.id)]})
