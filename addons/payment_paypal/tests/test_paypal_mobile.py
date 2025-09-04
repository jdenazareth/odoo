# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import Command
from odoo.tests import tagged

from odoo.addons.payment.tests.http_common import PaymentHttpCommon
from odoo.addons.payment_paypal.tests.common import PaypalCommon


@tagged('post_install', '-at_install')
class PaypalMobileUITest(PaypalCommon, PaymentHttpCommon):
    browser_size = '375x667'
    touch_enabled = True

    def test_mobile_ecommerce_paypal_button(self):
        """Check for the presence of the PayPal button on mobile checkout page."""
        if self.env['ir.module.module']._get('website_sale').state != 'installed':
            self.skipTest("This test requires website_sale module to be installed.")

        user_admin = self.quick_ref('base.user_admin')
        user_admin.write({
            'street': '215 Vine St',
            'city': 'Scranton',
            'zip': '18503',
            'country_id': self.quick_ref('base.us'),
            'state_id': self.env['ir.model.data']._xmlid_to_res_id('base.state_us_39'),
            'phone': '+1 555-555-5555',
            'email': 'admin@yourcompany.example.com',
        })

        product = self.env['product.product'].create({'name': "$5", 'list_price': 5.0})
        self.env['sale.order'].create({
            'partner_id': user_admin.partner_id.id,
            'order_line': [Command.create({'product_id': product.id})],
            'website_id': self.env['website'].get_current_website().id,
        })

        self.start_tour('/shop/payment', 'test_paypal_mobile_available_button', login='admin')
