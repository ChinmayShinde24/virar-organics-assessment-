# Virar Organics

Full-stack grocery store: **Express + MongoDB** backend and **React + Vite** frontend. Online payments use **Razorpay**.

---

## Clone the project

```bash
git clone https://github.com/ChinmayShinde24/virar-organics-assessment-.git
cd virar-organics-assessment-
```

You need **Node.js 18+** and a **MongoDB** instance (local or Atlas).

---

## Backend setup

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/benzene
JWT_SECRET=your_jwt_secret
ADMIN_SECRET=your_admin_setup_secret
NODE_ENV=development

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
RAZORPAY_CURRENCY=INR
```

Start the API:

```bash
npm run dev
```

Server runs at `http://localhost:3000`.

### Optional: create an admin user

```bash
curl -X POST http://localhost:3000/api/auth/create-admin \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Admin\",\"email\":\"admin@example.com\",\"phone\":\"9999999999\",\"password\":\"yourpassword\",\"adminSecret\":\"your_admin_setup_secret\"}"
```

---

## Frontend setup

Open a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```

Start the UI:

```bash
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

---

## Quick start (both)

| Step | Command |
|------|---------|
| 1. Clone | `git clone https://github.com/ChinmayShinde24/virar-organics-assessment-.git` |
| 2. Backend deps | `cd backend && npm install` |
| 3. Backend env | Create `backend/.env` (see above) |
| 4. Backend run | `npm run dev` |
| 5. Frontend deps | `cd frontend && npm install` |
| 6. Frontend env | Create `frontend/.env` (see above) |
| 7. Frontend run | `npm run dev` |

---

## PART 3 – Two real-world problems

### Problem 1 – Last item in stock

**Problem:** Two customers try to buy the last unit at the same time. The store must never sell stock that does not exist.

**Approach:** Stock is reserved with an **atomic conditional update** in MongoDB when an item is added to the cart (not with a read-then-write).

Implementation: `backend/src/helpers/cart.js` → `reserveVariantStock`.

```js
Product.findOneAndUpdate(
  {
    _id: productId,
    isActive: true,
    variants: {
      $elemMatch: {
        _id: variantId,
        stock: { $gte: quantity },  // only match if enough stock
      },
    },
  },
  {
    $inc: { "variants.$[variant].stock": -quantity },
  },
  {
    arrayFilters: [{ "variant._id": variantId }],
  }
);
```

**Why this works**

1. The filter `stock: { $gte: quantity }` and the `$inc` run as **one atomic operation**.
2. If stock is `1` and two requests both ask for `1`, only **one** update matches and succeeds. The other gets `null` and the API returns “no stock”.
3. There is no window between “check stock” and “decrement stock” where both buyers can pass.

Stock is restored when cart quantity is decreased or an unpaid/cancelled order returns inventory (`restoreVariantStock` / `restoreOrderStock`), using an idempotent `stockRestored` flag on the order so cancel does not restore twice.

---

### Problem 2 – Payment done, order not updated

**Problem:** A customer pays online but closes the browser before returning to the site. The order must still become **Paid**. The same order must not be marked paid twice.

**Approach:** Two paths mark payment complete; both share one idempotent helper.

1. **Browser return path** – `POST /api/orders/verify` after Razorpay Checkout succeeds (HMAC signature check with key secret).
2. **Webhook path** – `POST /api/orders/webhook` when Razorpay sends `payment.captured` or `order.paid` (HMAC check with webhook secret on the raw body).

Webhook URL (live example):

```text
https://<your-backend-host>/api/orders/webhook
```

Configure the same secret in the Razorpay dashboard and as `RAZORPAY_WEBHOOK_SECRET`.

**Idempotency – how we avoid marking the same order twice**

Shared helper: `backend/src/helpers/orderPayment.js` → `markOrderPaid`.

```js
// Fast path: already paid → no-op
if (order.paymentStatus === "paid") {
  return { alreadyPaid: true, order };
}

// Atomic transition: only update if not already paid
Order.findOneAndUpdate(
  { _id: order._id, paymentStatus: { $ne: "paid" } },
  { $set: { paymentStatus: "paid", razorpayPaymentId, ... } }
);
```

**Why this works**

1. If verify and webhook both run, the first sets `paymentStatus` to `paid`.
2. The second either hits the early `alreadyPaid` return or the `paymentStatus: { $ne: "paid" }` filter fails, so the cart is **not cleared twice** and status is not rewritten incorrectly.
3. Webhook signature failures are rejected; after a valid signature we respond `200` so Razorpay does not retry forever for handled events.

So even if the user never comes back to the frontend, the webhook still marks the order **Paid**, and a later verify (or a duplicate webhook) is a safe no-op.
