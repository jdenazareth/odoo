# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import fields, models


class PosReceipt(models.TransientModel):
    # Transcient model for receipts queue for Epson Server Direct Print
    _name = 'pos.receipt'

    _description = 'Point of Sale Receipt'
    _transient_max_count = 250
    _transient_max_hours = 1

    access_token = fields.Char(string="Access Token")
    receipt = fields.Text(string="Receipt")
    job_id = fields.Char(string="Job ID")
    state = fields.Selection([('queued', 'Queued'), ('sent_to_printer', "Sent to printer")], default="queued")
