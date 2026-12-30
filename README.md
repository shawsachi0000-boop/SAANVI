# SAANVI Frontend Starter

## Files
- `index.html` — existing SAANVI storefront design preserved; cart, search, categories, wishlist and WhatsApp enquiry.
- `admin.html` — local preview dashboard for sample catalogue and order enquiries.
- `config.example.js` — placeholders for the later Supabase integration.

## Deploy on GitHub Pages
Upload/replace `index.html` and add `admin.html` at the root of the `main` branch. Then open:
- Store: `https://shawsachi0000-boop.github.io/SAANVI/`
- Admin preview: `https://shawsachi0000-boop.github.io/SAANVI/admin.html`

## Important limitations
This is a frontend preview, not a production ecommerce backend. Cart, wishlist and order enquiries are stored in the current browser's localStorage. The admin preview accepts any non-empty email/password and is NOT secure authentication. The sample catalogue is hard-coded. WhatsApp ordering remains disabled until the store owner's real WhatsApp number is configured in `index.html` (`STORE.whatsappNumber`).
Do not collect real customer information or use this admin preview for live business operations.

## Next stage
Connect Supabase Auth, Postgres, Storage and Row Level Security. Secure checkout and payment confirmation must be handled server-side (e.g. Supabase Edge Functions/RPC); never put a Supabase service-role key or payment secret in browser JavaScript.
