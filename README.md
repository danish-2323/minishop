# MiniShop — E-commerce Frontend

**Author:** Danish M

MiniShop is a browser-based storefront prototype for browsing products and interacting with common shopping workflows. The current codebase includes product catalogue data, cart and wishlist interfaces, account-related functionality and integrations intended for Firebase services.

## Features represented in the application
- Product catalogue with categories and product details.
- Product search and category filtering.
- Shopping cart and wishlist interfaces.
- Account registration and sign-in flows.
- Firebase Authentication and Firestore integration.
- Google sign-in and password-reset workflows.
- Razorpay checkout integration placeholder.

Some integrations require valid project configuration and may not be operational in a fresh checkout.

## Technology stack
- HTML5
- CSS3
- JavaScript
- Firebase Authentication
- Cloud Firestore
- Razorpay test-mode integration

## Run locally

Clone the repository:

~~~bash
git clone https://github.com/danish-2323/minishop.git
cd minishop
~~~

Open index.html through a local development server. Configure Firebase and payment settings before testing connected workflows.

## Configuration and security

The application source contains client-side Firebase configuration. Firebase web configuration values are not equivalent to server credentials, but the Firebase project must be protected with correctly configured Authentication settings, Firestore Security Rules, authorised domains and usage restrictions.

Never place Firebase Admin credentials, private service-account keys or payment secrets in frontend code. Payment verification and order finalisation must be performed by a trusted backend. Replace test placeholders and validate the full payment flow before any real transaction.

## Limitations
- A client-side prototype is not a complete production e-commerce system.
- Client-side cart and pricing values must not be trusted for payment processing.
- Inventory, order fulfilment, refunds and payment verification require secure server-side handling.
- Review Firebase rules and deployment configuration before public use.

## Author

Danish M
