# SAANVI — Reference Design Storefront

This version follows the supplied reference screenshots: clean white/light-grey marketplace layout, SAANVI burgundy-and-gold emblem, category tiles, trending products, cart and order enquiry.

## Publish with GitHub Pages
1. Create/open your GitHub repository.
2. Upload `index.html` to the repository root.
3. Open **Settings → Pages**.
4. Select **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
5. Wait for GitHub to display the published website URL.

## Before using orders
In `index.html`, find `const STORE={whatsappNumber:"91XXXXXXXXXX"};` and replace the placeholder with your WhatsApp number including country code, digits only.
Replace the sample products and prices with products you can actually supply.

## Important
This is a static front-end storefront. Cart data is stored in the visitor's browser. It does not yet have a secure database, seller/admin login, live stock, payment gateway, automated shipping or order-management backend. The order flow sends an enquiry to WhatsApp after the customer submits it. Confirm prices, availability, delivery and payment before accepting orders.
