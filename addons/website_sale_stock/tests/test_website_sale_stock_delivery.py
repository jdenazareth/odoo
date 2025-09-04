# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo.tests import tagged

from odoo.addons.payment.tests.common import PaymentCommon
from odoo.addons.sale.tests.common import SaleCommon
from odoo.addons.website.tools import MockRequest
from odoo.addons.website_sale.controllers.delivery import WebsiteSaleDelivery
from odoo.exceptions import ValidationError


@tagged('post_install', '-at_install')
class TestWebsiteSaleStockDeliveryController(PaymentCommon, SaleCommon):
    def setUp(self):
        super().setUp()
        self.website = self.env.ref('website.default_website')
        self.Controller = WebsiteSaleDelivery()

    def test_validate_payment_with_no_available_delivery_method(self):
        """
        An error should be raised if you try to validate an order with a storable
        product without any delivery method available
        """
        storable_product = self.env['product.product'].create({
            'name': 'Storable Product',
            'sale_ok': True,
            'type': 'product',
            'website_published': True,
        })
        carriers = self.env['delivery.carrier'].search([])
        carriers.write({'website_published': False})

        with MockRequest(self.env, website=self.website):
            self.website.sale_get_order(force_create=True)
            self.Controller.cart_update_json(product_id=storable_product.id, add_qty=1)
            with self.assertRaises(ValidationError):
                self.Controller.shop_payment_validate()

    def test_validate_order_out_of_stock_zero_price(self):
        """
        An error should be raised if you try to validate an order for
        an out of stock product with 0 price
        """
        storable_product = self.env['product.product'].create({
            'name': 'Storable Product',
            'sale_ok': True,
            'type': 'product',
            'website_published': True,
            'allow_out_of_stock_order': False,
            'lst_price': 0,
        })

        def update_stock(quant):
            self.env['stock.quant'].with_context(inventory_mode=True).create({
                'product_id': storable_product.id,
                'inventory_quantity': quant,
                'location_id': self.env.user._get_default_warehouse_id().lot_stock_id.id,
            }).action_apply_inventory()

        update_stock(10)

        with MockRequest(self.env, website=self.website):
            self.website.sale_get_order(force_create=True)
            res = self.Controller.cart_update_json(product_id=storable_product.id, add_qty=12.0)
            self.assertEqual(res['cart_quantity'], 10.0)

            self.Controller.clear_cart()
            update_stock(12)
            res = self.Controller.cart_update_json(product_id=storable_product.id, add_qty=12.0)
            self.assertEqual(res['cart_quantity'], 12.0)

            update_stock(10)
            with self.assertRaises(ValidationError):
                self.Controller.shop_payment_validate()
