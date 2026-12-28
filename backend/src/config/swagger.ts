export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "DINE FAST API",
    version: "1.0.0",
    description:
      "Complete Swiggy-style multi-vendor food delivery API for Customer App, Restaurant Panel, Delivery Partner App & Super Admin Panel (Indore, INR).",
  },
  servers: [{ url: "/api/v1", description: "Version 1 REST API" }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  paths: {
    "/health": { get: { summary: "API & DB health check", responses: { "200": { description: "OK" } } } },
    "/auth/otp/send": { post: { summary: "Send mobile login OTP (sandbox logs in dev)", responses: { "200": { description: "OTP sent" } } } },
    "/auth/otp/verify": { post: { summary: "Verify OTP & issue JWT + refresh token", responses: { "200": { description: "Tokens issued" } } } },
    "/auth/login": { post: { summary: "Email/password login (Partner, Rider, Admin)", responses: { "200": { description: "Tokens issued" } } } },
    "/auth/register": { post: { summary: "Register new account", responses: { "201": { description: "Account created" } } } },
    "/auth/refresh": { post: { summary: "Rotate access & refresh tokens", responses: { "200": { description: "Rotated" } } } },
    "/catalog/home": { get: { summary: "Swiggy-style homepage payload (categories, banners, restaurants, offers)", responses: { "200": { description: "OK" } } } },
    "/catalog/restaurants": { get: { summary: "Search & filter restaurants", responses: { "200": { description: "OK" } } } },
    "/catalog/restaurants/{id}": { get: { summary: "Restaurant detail + full menu, variants & addons", responses: { "200": { description: "OK" } } } },
    "/cart": { get: { summary: "Get authenticated customer cart", security: [{ bearerAuth: [] }], responses: { "200": { description: "OK" } } } },
    "/cart/items": { post: { summary: "Add item to cart (single-restaurant enforcement)", security: [{ bearerAuth: [] }], responses: { "200": { description: "Updated" } } } },
    "/orders": { post: { summary: "Place order from cart (server-side pricing + transaction)", security: [{ bearerAuth: [] }], responses: { "201": { description: "Created" } } } },
    "/orders/group": { post: { summary: "Create shareable group ordering session", security: [{ bearerAuth: [] }], responses: { "201": { description: "Created" } } } },
    "/payments/razorpay/create-order": { post: { summary: "Create Razorpay order (test or safe sandbox)", security: [{ bearerAuth: [] }], responses: { "200": { description: "OK" } } } },
    "/payments/razorpay/verify": { post: { summary: "Verify Razorpay payment signature (HMAC-SHA256)", security: [{ bearerAuth: [] }], responses: { "200": { description: "Verified" } } } },
    "/partner/orders": { get: { summary: "Restaurant partner live order queue", security: [{ bearerAuth: [] }], responses: { "200": { description: "OK" } } } },
    "/delivery/offers": { get: { summary: "Ready-for-pickup delivery offers for online riders", security: [{ bearerAuth: [] }], responses: { "200": { description: "OK" } } } },
    "/admin/dashboard": { get: { summary: "Super Admin KPIs & platform overview", security: [{ bearerAuth: [] }], responses: { "200": { description: "OK" } } } },
  },
};
