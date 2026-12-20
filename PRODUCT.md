# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Pune households looking for a professional cook to prepare meals in their home. Cooks are the service providers whose customer-approved profiles help households choose a cook.

## Product Purpose

RasoiGo connects households with cooks who prepare meals in the customer's home using groceries supplied by the household.

## Positioning

RasoiGo is an in-home cooking service, not a food-delivery marketplace.

## Operating Context

Customers use the website to manage their account and saved addresses, then discover cooks who serve a confirmed Indian PIN code. Cooks work in the customer's home.

## Capabilities and Constraints

Customer and cook accounts use phone OTP registration/sign-in. Supabase Auth generates and verifies OTPs; a signed Send SMS Hook delivers them through the server-side Fast2SMS Edge Function using an approved WhatsApp authentication template. Legacy email/password login remains temporarily available for existing users without a linked phone identity. New customer OTP registrations go to profile onboarding; returning customers go to their dashboard. Customer registration, profile editing, address management, one-time/recurring booking requests, and food-catalogue browsing are implemented. After customer sign-in, customers can browse dishes or optional extras, choose one-time or recurring timing, then select an available cook or request auto-assignment. Selected menu items are validated against the active catalogue and saved with the booking. Bookings are confirmed once the database reserves an eligible active cook. Cook registration creates a pending application with a verified phone, cuisines, service PIN codes, weekly availability, optional experience, and an optional introduction. Admins review and approve or reject applications; either verified phone OTP or, for legacy applications, confirmed email is required before approval. Approval activates the cook profile, which appears in the admin cooks directory grouped by service PIN code. Cooks serving multiple PIN codes are counted in each location group but once in the overall total. OTP admin access is protected by a server-side `ADMIN_PHONES` allowlist; `ADMIN_EMAILS` is a temporary fallback. Approved cooks can sign in to a separate portal to review confirmed orders, customer addresses, visit times, and a live visit countdown. The local cook catalog starts empty; add approved cook profiles and verified availability before promising that a booking can be made. The food catalogue is sourced from `docs/rasoigo-food-catalogue-pune.json`; customers can filter by meal, dietary type, and subcategory and select dishes individually. Optional accompaniments and beverages remain separate. Dish photographs have not been supplied; the menu shows clearly labeled placeholders until approved images are available. Prices, serving sizes, ingredients, allergens, and preparation times are intentionally not specified. Payments, booking cancellation, ratings, and cook-initiated booking changes are not implemented. Do not invent cook profiles, availability, prices, ratings, or credentials. Only show cook details they have authorized for customer display and service areas confirmed by the business.

## Brand Commitments

The product is named RasoiGo and uses the existing promise: “Your home. Your kitchen. Your cook.”

## Evidence on Hand

The repository contains no customer reviews, ratings, cook photographs, or verified-credential data. Use only supplied, approved cook profile details.

## Product Principles

- Cooking happens in the customer's home with household-supplied groceries.
- Show cooks only for confirmed active service areas.
- Keep profile claims factual and limited to approved information.
- Confirm availability and reserve a cook before showing a booking as confirmed.
