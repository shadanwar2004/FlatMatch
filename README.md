# FlatMatch

Find a flatmate who fits how you live. Swipe on profiles, match on lifestyle, budget and location, then chat. It is for flatmates, not dating.

Built with MongoDB, Express, React and Node (MERN), with Socket.IO for real-time chat.

## What it does

**Accounts**
- Sign up and log in, with an email confirmation link before using Discover and chat.
- Forgot and reset password by email. Change password. Pause or delete your profile.

**Profile**
- Flat situation: I have a flat, I need a flat, or let's find a flat together.
- Location by current position, area search or pincode. Budget range.
- Lifestyle: smoking, drinking, food, sleep time, cleanliness, guests, cooking, pets.
- Optional flat type and furnishing (never used in the match score).
- Optional mobile number, visible only to the admin.

**Discover and matching**
- Swipe cards with a compatibility score from 0 to 100.
- Your own city first. If nobody suits you there, it offers other cities, best match first.
- Filters, distance sorting, and a mutual like becomes a match.

**Chat**
- Real-time messages, photos (for example flat pictures), a shared location pin and live location.

**Safety**
- Report a person with a reason and block or unblock them.
- A reported chat sends its last messages to the admin as evidence.

**Admin panel** (`/admin`)
- All users with search and filters by location, status and gender. Edit, block, unblock or delete, with a warning first.
- Reports in three sections: serious (sexual harassment or nude images, one report is enough), reported by 5 or more people, and all reports. Filter by reason, read the chat evidence.
- Message a reporter, a reported user or everyone. Users read these in their Inbox.

## How matching works

The score is out of 100: smoking 15, sleep time 15, cleanliness 15, budget overlap 15, food 12, pets 10, drinking 8, guests 7, cooking 3. Flat type and furnishing are not part of it. A person with a flat is shown to people who need a flat, and the other way round. People who want to find a flat together see each other.

Exact positions are never shown to other users, only the distance in whole kilometres.

## Run it on your computer

You need Node 22 and a MongoDB database (a free MongoDB Atlas cluster works).

```
cd server
npm install
cp .env.example .env        # on Windows: copy .env.example .env
```

Open `server/.env` and set `MONGO_URI` and a long random `JWT_SECRET`. Then:

```
npm run dev                 # backend on http://localhost:5050
```

In a second terminal:

```
cd client
npm install
npm run dev                 # app on http://localhost:5173
```

Without a Brevo key, emails (confirmation and reset) are printed in the server terminal, link included.

On your computer the admin login is `admin@flatmatch.com` with password `Admin@12345`, at http://localhost:5173/admin.

## Settings (server/.env, or the Environment tab on Render)

| Name | What it is |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string, ending in `/flatmatch` |
| `JWT_SECRET` | Long random text that signs logins. Use a new one online |
| `PORT` | 5050 locally. Render sets it for you |
| `NODE_ENV` | `production` online |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin panel login. Online it needs a password of 10+ characters, or the panel stays off |
| `BREVO_API_KEY`, `MAIL_FROM` | Sends emails. `MAIL_FROM` must be a sender verified in Brevo |
| `APP_URL` | The site address, used in email links, for example `https://flatmatch.onrender.com` |
| `DEMO_PROFILES` | `true` adds 10 labelled sample profiles (2 each in Kolkata, Hyderabad, Bangalore, Delhi, Mumbai). `false` removes them |

## Put it online (free)

1. Push the code to a private GitHub repository. `.env` is ignored by Git and must never be uploaded.
2. On Render create a **Web Service** from the repository.
   - Build command: `npm run build`
   - Start command: `npm start`
3. Add the settings above in **Environment**, with `NODE_ENV=production`.
4. In MongoDB Atlas, under **Network Access**, allow access from anywhere (`0.0.0.0/0`), because Render's address changes.
5. Open the site, sign up once to check the email arrives, then log in at `/admin`.

The free Render plan sleeps after a while without visitors, so the first visit can take about a minute.

## Before real users arrive

- Use a fresh `JWT_SECRET`, a strong database password and a strong `ADMIN_PASSWORD`.
- Never run `npm run seed` on the live database. It creates test accounts with a known password.
- Remove old test accounts with `npm run remove-seed` (run in `server`, it only touches `@seed.test` emails).
- Mail from a Gmail sender can land in spam. For reliable delivery use an address on your own domain and verify the domain in Brevo.
- Chat photos are stored in the database, so keep an eye on the Atlas free storage (512 MB).

## Project layout

```
server/
  models/        User, Swipe, Match, Message, Block, Report, ChatImage, Notice, Admin
  routes/        auth, profile, discover, matches, places, safety, admin
  middleware/    login and email checks
  utils/         compatibility score, geo, cities, email, demo profiles, admin setup
  socket.js      real-time chat and live location
  seed.js        local test accounts only
client/src/
  pages/         Landing, Auth, Profile, ProfileView, Discover, Matches, Chat, Inbox, Admin
  components/    report and block dialogs, chat photo
```

## Tests

There is no automated test setup in the repository. The checklist used before launch: sign up and confirm email, fill the profile, match two accounts, chat with text, photo and location, report and block, then check the admin panel and password reset.
