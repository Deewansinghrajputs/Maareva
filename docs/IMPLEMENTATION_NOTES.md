# Implementation notes

## Source and brand assets

The requested reference image `docs/reference/maa-reva-catalog.jpg` was missing from the supplied project. The written brief was used for the display name, tagline, palette, product names, category names, prices, and WhatsApp number. No additional poster-only contact details or claims were added. The site uses drawn placeholders until authentic product photos and the poster are supplied.

## Pricing and delivery

Prices are stored as integer paise in MongoDB. Weight-priced products use grams in the cart and are priced from the current per-kilogram catalog price. Packets and 200-gram atta packs use whole-number quantities. The API recalculates all line totals and order totals when checkout is submitted.

No delivery charge was specified. The seed leaves it unset and order creation is unavailable until an admin configures it. An explicit zero is accepted if the business chooses free delivery.

## Payments and sales

No payment method or provider was specified, so checkout records an order without claiming payment was collected. Payment status starts as `pending`; the admin may update it manually. Dashboard sales count only orders marked `paid`.

## Inventory and uploads

Seeded products begin with inventory tracking disabled because stock quantities were not supplied. Admins can enable stock tracking and set quantities. Uploaded images are type-checked and stored under `backend/uploads/products`; production deployments need persistent shared storage or an object-storage replacement.
