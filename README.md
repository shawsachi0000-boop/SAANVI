# SAANVI Frontend Package

## Files
- `index.html` — original SAANVI storefront design and brand mark retained.
- `style.css` — shared responsive styling extracted from the original page.
- `products.js` — sample product catalogue and categories.
- `app.js` — search, category filtering, product detail, cart, wishlist and browser storage.
- `product.html` — product details page.
- `checkout.html` — local order enquiry form.
- `login.html` — local customer profile preview.
- `account.html` — local profile and enquiry history.
- `admin.html`, `admin.js` — local admin preview with product add/edit/delete and order status updates.
- `config.example.js` — safe placeholders for later backend setup.

## Important limitations
This is a frontend-only preview. LocalStorage data exists only in the same browser/device and is not shared with customers or the store owner. The admin login is not secure. Checkout records an enquiry locally; no payment is processed and no real order is transmitted. Supabase authentication, database, storage, server-side order validation and payment verification must be configured before public business use. Never expose service-role keys or payment secrets in browser files.

## Deploy
Upload all files to the root of the same GitHub Pages repository, preserving file names. Open `index.html` through the GitHub Pages URL.


Brand asset: saanvi-logo.png is the supplied original SAANVI burgundy-and-gold emblem and wordmark. Keep it in the same root folder as the HTML files.


Branding update: The supplied S + gold leaf/wave emblem is shown beside the SAANVI name in the storefront header and admin dashboard. Keep saanvi-emblem.png in the same folder as the HTML files.
