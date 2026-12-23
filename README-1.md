<div align="center">

<img src="assets/images/logo.png" alt="TableBooking logo" width="110" />

# TableBooking

### Reserve a table in seconds. Walk in to a table that's ready.

A cross-platform mobile app that lets diners discover restaurants, book a table for a chosen date, time and seating type, and track the booking live — while restaurant owners and admins manage everything from the same app.

![Expo](https://img.shields.io/badge/Expo-SDK_57-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.86-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![NativeWind](https://img.shields.io/badge/NativeWind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-yellow)

[Features](#-features) · [Tech stack](#-tech-stack) · [Architecture](#-architecture) · [Project structure](#-project-structure) · [Getting started](#-getting-started) · [API reference](#-api-reference) · [Roadmap](#-roadmap)

</div>

---

## 📖 About

Booking a table at a busy restaurant usually means phone calls, waiting on hold and showing up to a full house. **TableBooking** fixes that for the Pakistani dining market:

- **Diners** browse restaurants, pick a date, time, party size and seating, and get an instant booking they can follow from *pending* to *confirmed*.
- **Restaurant owners** set up their venue, see incoming requests in real time and confirm or reject them in a tap.
- **Admins** keep the whole platform healthy: users, restaurants, bookings and featured listings.

One mobile app, three roles, one MongoDB-backed API.

<!--
  📸 SCREENSHOTS — drop your images into docs/screenshots/ and uncomment this block.

<div align="center">
  <img src="docs/screenshots/login.png" width="200" />
  <img src="docs/screenshots/home.png" width="200" />
  <img src="docs/screenshots/book-a-table.png" width="200" />
  <img src="docs/screenshots/booking-details.png" width="200" />
</div>
-->

## ✨ Features

### 🍽️ For customers

| | |
|---|---|
| **Account** | Sign up and log in, "remember me" with the token kept in the device's secure storage, and email **OTP password reset** |
| **Discover** | Restaurant listing, **featured** restaurants, and a detailed page for each venue (cuisines, hours, address, photos, rating) |
| **Book a table** | Choose date, time, number of guests, seating type, floor and an optional special request — validated against opening hours and **seat capacity per time slot** |
| **Track it** | Booking confirmation screen and a details screen that refreshes the status automatically (*pending → confirmed / rejected → completed*) |
| **Manage** | My bookings list and one-tap **cancel** while a booking is pending or confirmed |
| **Favourites** | Heart a restaurant to save it; toggle from anywhere |
| **Reviews** | Rate and review a restaurant after a completed booking; edit or delete your review |
| **Notifications** | In-app notification centre with a bell and unread badge; updates when a booking is confirmed, rejected or when an owner replies to a review |
| **Profile** | Avatar upload, profile editing, **Food Interest** cuisine picker and account deletion |

### 🏪 For restaurant owners

- Create and edit your restaurant: name, cuisines, city, address, phone, description, opening and closing time, floors, seating types, seat capacity and photos
- Dashboard of every booking for your restaurant, with instant search by booking code, customer, time or status
- **Confirm or reject** pending requests, and mark confirmed bookings **completed** once the meal has started
- Clean up rejected or cancelled bookings
- Read customer reviews and **reply** to them
- In-app notifications for new booking requests and new reviews

### 🛡️ For admins

- Platform **stats** dashboard
- **Email alert** for every new booking (sent to all admin accounts, plus an optional `ADMIN_EMAIL`)
- Browse **all users**, **all restaurants** and **all bookings**
- **Activate / deactivate** a restaurant and toggle its **featured** status

### 🔒 Built-in safeguards

- JWT authentication (7-day tokens) with role-based route guards: `customer`, `restaurant`, `admin`
- Passwords hashed with **bcrypt**
- **Rate limiting** on login, signup and image-upload endpoints
- **Signed, direct-to-Cloudinary uploads**: the API only hands out short-lived signatures, restricted to JPG/PNG/WebP
- Cascade clean-up when a user or restaurant is deleted, so no orphaned bookings, reviews or notifications are left behind
- Emails never block a request: a failed email is logged, not thrown
- Booking validation: opening hours, seat capacity per time slot, and valid dates and times

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| **Mobile app** | [Expo](https://expo.dev) SDK 57, [React Native](https://reactnative.dev) 0.86, React 19, [Expo Router](https://docs.expo.dev/router/introduction/) (file-based routing, typed routes), React Compiler |
| **Styling** | [NativeWind](https://www.nativewind.dev) 4 (Tailwind CSS 3), React Native Paper, `expo-linear-gradient` |
| **Device features** | `expo-secure-store`, `expo-image-picker`, `expo-image`, `@react-native-community/datetimepicker`, `@react-native-picker/picker`, Reanimated |
| **Language** | TypeScript (app and API) |
| **API** | Node.js, [Express 5](https://expressjs.com), run with `tsx` (ES modules) |
| **Database** | MongoDB with [Mongoose](https://mongoosejs.com) 9 |
| **Auth & security** | JSON Web Tokens, bcrypt, `express-rate-limit`, CORS |
| **Media** | [Cloudinary](https://cloudinary.com) (signed uploads) |
| **Email** | [Nodemailer](https://nodemailer.com) over SMTP (OTP codes and booking emails) |

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Mobile["📱 Expo app (React Native)"]
        UI["Screens · src/app<br/>Expo Router"]
        API["API layer · src/api"]
        UI --> API
    end

    subgraph Server["🖥️ Express API · backend/"]
        R["Routes"] --> M["Auth & rate-limit<br/>middleware"] --> C["Controllers"]
    end

    DB[("🍃 MongoDB")]
    CDN["☁️ Cloudinary"]
    SMTP["✉️ SMTP server"]

    API -- "REST · JSON · JWT" --> R
    C --> DB
    C -- "OTP & booking emails" --> SMTP
    C -- "signed upload params" --> API
    API -- "direct image upload" --> CDN
```

### Booking lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending: Customer books a table
    pending --> confirmed: Restaurant confirms
    pending --> rejected: Restaurant rejects
    pending --> cancelled: Customer cancels
    confirmed --> cancelled: Customer cancels
    confirmed --> completed: Restaurant marks completed<br/>(after the start time)
    completed --> [*]: Customer can leave a review
    rejected --> [*]
    cancelled --> [*]
```

## 📁 Project structure

The Expo app lives at the repository root and the API sits next to it in `backend/`.

```text
restaurant-booking-table/
├── src/                          # 📱 Mobile app
│   ├── api/                      #   Typed API clients (one file per resource)
│   │   ├── config.ts             #     API base URL + fetch with timeout
│   │   ├── authApi.ts
│   │   ├── bookingApi.ts
│   │   ├── restaurantApi.ts
│   │   ├── favoritesApi.ts
│   │   ├── reviewApi.ts
│   │   ├── notificationApi.ts
│   │   ├── uploadApi.ts
│   │   └── adminApi.ts
│   ├── app/                      #   Screens (Expo Router: every file is a route)
│   │   ├── _layout.tsx           #     Root layout
│   │   ├── index.tsx             #     Login
│   │   ├── singup.tsx            #     Sign up
│   │   ├── forgotpassword.tsx    #     OTP password reset
│   │   ├── home.tsx              #     Customer home
│   │   ├── listRestaurants.tsx   #     Browse restaurants
│   │   ├── bookAtable.tsx        #     Booking form
│   │   ├── tableRequirements.tsx #     Seating / requirements step
│   │   ├── bookingConfirmation.tsx
│   │   ├── bookingDetails.tsx    #     Live booking status
│   │   ├── listBookings.tsx      #     My bookings
│   │   ├── favorite.tsx          #     Favourites
│   │   ├── featured.tsx          #     Featured restaurants
│   │   ├── notification.tsx      #     Notification centre
│   │   ├── profile.tsx
│   │   ├── locationPage.tsx
│   │   ├── restaurant/           #     🏪 Restaurant-owner area
│   │   │   ├── createRestaurant.tsx
│   │   │   ├── restaurantDashboard.tsx
│   │   │   ├── restaurantOwner.tsx
│   │   │   ├── restaurantProfile.tsx
│   │   │   ├── restaurantReviews.tsx
│   │   │   └── revised.tsx
│   │   ├── admin/                #     🛡️ Admin area
│   │   │   ├── adminDashboard.tsx
│   │   │   ├── allBookings.tsx
│   │   │   ├── allUsers.tsx
│   │   │   └── restaurants.tsx
│   │   └── components/           #     Shared UI (AvatarPicker, ImageUploader,
│   │                             #       NotificationBell, RestaurantForm, ReviewModal …)
│   └── utils/                    #   Booking helpers and form validation
│
├── backend/                      # 🖥️ REST API
│   ├── server.ts                 #   Entry point: middleware + route mounting
│   ├── config/                   #   MongoDB connection, Cloudinary config
│   ├── models/                   #   User · Restaurant · Booking · Review · Notification
│   ├── controllers/              #   Business logic for each resource
│   ├── routes/                   #   Express routers (one per resource)
│   ├── middleware/               #   JWT protect/authorize, rate limiters
│   └── utils/                    #   Mailer, booking emails & notifications,
│                                 #   time helpers, rating maths, cascade deletes, validation
│
├── assets/                       # Images, icons, splash screen
├── app.json                      # Expo config
├── tailwind.config.js            # Tailwind / NativeWind theme
├── babel.config.js · metro.config.js · global.css
├── tsconfig.json
└── package.json
```

## 🚀 Getting started

### Prerequisites

- **Node.js 20+** (22 LTS recommended) and npm
- A **MongoDB** database: local, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- A **Cloudinary** account (free tier is fine) for image uploads
- An **SMTP** account for emails (Gmail app password, Brevo, Mailtrap, etc.)
- **Expo Go** on a phone, or an Android emulator / iOS simulator

### 1. Clone

```bash
git clone https://github.com/khuram92/restaurant-booking-table.git
cd restaurant-booking-table
```

### 2. Run the API

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
# Server
PORT=3000

# Database
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/<database>

# Auth
JWT_SECRET=replace-with-a-long-random-string

# Email (OTP + booking emails)
SMTP_HOST=smtp.example.com
SMTP_PORT=465
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
EMAIL_FROM="TableBooking <no-reply@example.com>"

# Cloudinary (image uploads)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

Start it:

```bash
npm run server      # development: restarts on file changes
```

You should see `MongoDB connected successfully` and `Server is running at http://localhost:3000`. Opening that address in a browser shows **Server is Live!**

<details>
<summary><b>Optional backend variables</b></summary>

| Variable | Default | What it does |
|---|---|---|
| `ADMIN_EMAIL` | none | An extra address that receives new-booking emails, in addition to every admin account |
| `RESTAURANT_TZ_OFFSET_MINUTES` | `300` (UTC+5, Pakistan) | Time-zone offset used to interpret booking dates and times |

</details>

### 3. Run the mobile app

From the repository root:

```bash
npm install
```

Create `.env` in the repository root and point the app at your API:

```env
EXPO_PUBLIC_API_URL=http://<address-of-your-api>:3000/api
```

| Where the app runs | Use this address |
|---|---|
| Android emulator *(default if the variable is missing)* | `http://10.0.2.2:3000/api` |
| iOS simulator | `http://localhost:3000/api` |
| Physical phone on the same Wi-Fi | `http://<your-computer-LAN-IP>:3000/api` |
| Production | an `https://` URL (the app warns when a release build uses plain `http`) |

Start Expo:

```bash
npx expo start
```

Then press `a` for Android, `i` for iOS, or scan the QR code with Expo Go.

### 4. Create your first accounts

1. Sign up from the app as a **Customer** and as a **Restaurant** owner. A restaurant owner is guided to set up their restaurant.
2. To create an **admin**, set `role` to `"admin"` on a user document in MongoDB.

### Scripts

| Where | Command | Description |
|---|---|---|
| root | `npm start` | Start the Expo dev server |
| root | `npm run android` / `npm run ios` / `npm run web` | Start Expo and open on a platform |
| root | `npm run lint` | Lint the app |
| root | `npx tsc --noEmit` | Type-check the app |
| `backend/` | `npm run server` | API in watch mode (`nodemon` + `tsx`) |
| `backend/` | `npm start` | API without watch mode |
| `backend/` | `npm run build` | Compile the API to `backend/dist` with `tsc` |

## 📡 API reference

Base URL: `http://localhost:3000/api`

Protected endpoints expect a JWT in the `Authorization: Bearer <token>` header. The **Access** column shows who may call each route.

<details open>
<summary><b>Auth</b> · <code>/api/auth</code></summary>

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/signup` | Public (rate-limited) | Create an account |
| `POST` | `/login` | Public (rate-limited) | Log in and receive a JWT |
| `POST` | `/forgot-password` | Public | Email a one-time code |
| `POST` | `/verify-otp` | Public | Check the one-time code |
| `POST` | `/reset-password` | Public | Set a new password |
| `GET` | `/me` | Logged in | Current user |
| `PATCH` | `/me` | Logged in | Update profile |
| `DELETE` | `/me` | Logged in | Delete account |

</details>

<details>
<summary><b>Restaurants</b> · <code>/api/restaurants</code></summary>

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/` | Public | List restaurants |
| `GET` | `/featured` | Public | Featured restaurants |
| `GET` | `/mine` | Restaurant, Admin | The signed-in owner's restaurant |
| `GET` | `/:id` | Public (optional login) | Restaurant details |
| `POST` | `/` | Restaurant, Admin | Create a restaurant |
| `PUT` | `/:id` | Restaurant, Admin | Update a restaurant |
| `DELETE` | `/:id` | Restaurant, Admin | Delete a restaurant and its related data |

</details>

<details>
<summary><b>Bookings</b> · <code>/api/bookings</code></summary>

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/` | Logged in | Create a booking |
| `GET` | `/` | Logged in | My bookings |
| `GET` | `/:id` | Logged in | One booking |
| `PATCH` | `/:id/cancel` | Logged in | Cancel a pending or confirmed booking |
| `GET` | `/restaurant` | Restaurant, Admin | Bookings for the owner's restaurant (`?status=` filter) |
| `PATCH` | `/:id/status` | Restaurant, Admin | Confirm, reject or complete a booking |
| `DELETE` | `/:id` | Restaurant, Admin | Delete a rejected or cancelled booking |

</details>

<details>
<summary><b>Favourites, reviews and notifications</b></summary>

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/favorites` | Logged in | My favourite restaurants |
| `POST` | `/api/favorites/:restaurantId/toggle` | Logged in | Add or remove a favourite |
| `GET` | `/api/reviews/restaurant/:restaurantId` | Public | Reviews of a restaurant |
| `GET` | `/api/reviews/mine` | Logged in | Reviews I wrote |
| `POST` | `/api/reviews` | Logged in | Write a review |
| `PATCH` | `/api/reviews/:id` | Logged in | Edit a review |
| `PUT` | `/api/reviews/:id/reply` | Restaurant, Admin | Reply to a review |
| `DELETE` | `/api/reviews/:id` | Logged in | Delete a review |
| `GET` | `/api/notifications` | Logged in | My notifications |
| `GET` | `/api/notifications/unread-count` | Logged in | Unread badge count |
| `PATCH` | `/api/notifications/read-all` | Logged in | Mark all as read |
| `PATCH` | `/api/notifications/:id/read` | Logged in | Mark one as read |

</details>

<details>
<summary><b>Uploads and admin</b></summary>

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/uploads/sign` | Logged in (rate-limited) | Get a signed Cloudinary upload for `type: "profiles"` or `"restaurants"` |
| `GET` | `/api/admin/stats` | Admin | Platform statistics |
| `GET` | `/api/admin/users` | Admin | All users |
| `GET` | `/api/admin/restaurants` | Admin | All restaurants |
| `GET` | `/api/admin/bookings` | Admin | All bookings |
| `PATCH` | `/api/admin/restaurants/:id/active` | Admin | Activate or deactivate a restaurant |
| `PATCH` | `/api/admin/restaurants/:id/featured` | Admin | Toggle featured status |

</details>

**Rate limits:** login 10 requests per 15 minutes · signup 10 per hour · image-upload signatures 40 per hour.

### Data model at a glance

| Model | Key fields |
|---|---|
| **User** | first and last name, email, phone, date of birth, address, `role` (`customer` · `restaurant` · `admin`), avatar, favourites, food interests |
| **Restaurant** | owner, name, cuisines, city, address, phone, images, opening/closing time, floors, seating types, available seats, rating, `isActive`, `isFeatured` |
| **Booking** | customer, restaurant, date, time, guests, seating type, floor, request, `status` (`pending` · `confirmed` · `rejected` · `completed` · `cancelled`) |
| **Review** | customer, restaurant, booking (one review per completed booking), rating 1–5, comment, owner reply |
| **Notification** | user, type, title, message, linked booking, `isRead` |

## 🗺️ Roadmap

- [x] Customer, restaurant and admin roles with JWT auth
- [x] Booking flow with capacity checks, live status and cancellation
- [x] Restaurant management, reviews and replies
- [x] Favourites, in-app notifications and email alerts
- [x] Admin dashboard
- [ ] **Pre-order food** so the meal is ready when guests arrive
- [ ] Sign in with Google (needs a development build)
- [ ] Menu management for restaurants
- [ ] Automated tests and CI

## 🤝 Contributing

Contributions are welcome. Fork the repo, create a feature branch, and open a pull request. Before submitting, run `npm run lint` and `npx tsc --noEmit` from the repository root.

## 👥 Contributors

- [khuram92](https://github.com/khuram92)
- Hash-devinfo

## 📄 License

Released under the [MIT License](LICENSE).

<div align="center">

⭐ If this project helps you, give it a star.

</div>
