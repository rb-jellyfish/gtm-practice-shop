# Practice shop

A small static shop for practising data layer checks and Google Tag Manager. Nothing is for sale.

- `config.js`: `gtmId` is the default container. Each person can enter a different ID on the page.
- `analytics.js`: sets the consent default (analytics and ads denied), then loads GTM.
- `shop.js`: products, pages and events.

Events: `virtual_page_view`, `view_item_list`, `view_item`, `add_to_cart`, `remove_from_cart`, `view_cart`, `begin_checkout`, `purchase`, `consent_update`.

To run it locally: `python -m http.server 8000`, then open http://localhost:8000.

Use a test GTM container and a test GA4 property only.
