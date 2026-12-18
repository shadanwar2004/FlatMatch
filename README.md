# FlatMatch: Tinder, but for flatmates (MERN)

## Features
- Signup / login (JWT, bcrypt)
- Lifestyle profile: location, budget, smoking, drinking, food, sleep, cleanliness, guests, work, cooking, pets
- Filters: city, area, max budget, food, smoking, drinking, sleep, cleanliness, pets
- Flat situation: "I have a flat", "I need a flat", or "neither of us has one". People only see those who fit
- Location: search an area or use your current location; distance on every card; filter by distance, sort nearest first
- Share a pin or a live location (15 min, 1 h, 8 h) inside a chat, with map and directions link
- Profile page that shows everything you saved, with Edit profile, Change password, pause and delete account
- Optional flat preferences (BHK, furnishing) that never change the match score
- Red * on every required field
- Matches your own city first; asks before showing other cities
- Swipe cards (drag, buttons or arrow keys) sorted by compatibility %
- Mutual like = match
- Real-time chat with matches (Socket.IO, typing indicator), unmatch

## Run it
You need Node 20+ and MongoDB (local, or a free MongoDB Atlas cluster).

**1. Backend** (terminal 1)
```bash
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env
# open .env: set MONGO_URI (keep as is for local Mongo) and change JWT_SECRET
npm run seed              # optional: adds 21 sample users
npm run dev               # http://localhost:5050
```

**2. Frontend** (terminal 2)
```bash
cd client
npm install
npm run dev               # open http://localhost:5173
```

**3. Try it**
Log in with `demo@seed.test` / `123456`. Seven sample users have already liked this
account, so you'll get matches as you swipe right.
The sample accounts are for local testing only. Don't seed a public deployment.

## Structure
```
server/
  models/      User, Swipe, Match, Message
  routes/      auth, profile, discover (+swipe), matches (+chat)
  middleware/  JWT check
  utils/       compatibility.js  <- the matching score
  seed.js
client/src/
  pages/       Auth, Profile, Discover, Matches, Chat
```

## API
| Method | Route | What it does |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | returns a token |
| GET, PUT | /api/profile/me | read / update your profile |
| GET | /api/discover?city=&food=... | filtered profiles with score |
| POST | /api/discover/swipe | `{ to, action: "like" \| "pass" }` |
| GET | /api/matches | your matches |
| GET, POST | /api/matches/:id/messages | chat |
| DELETE | /api/matches/:id | unmatch |

## How the match % works (out of 100)
Smoking 15, sleep 15, cleanliness 15, budget overlap 15, food 12, pets 10, drinking 8,
guests 7, cooking 3. Change the weights in `server/utils/compatibility.js`.

## Location and privacy
- Your profile location is rounded to about 1 km and never sent to other people, only your area and a whole-km distance.
- Place search uses the free OpenStreetMap-based Photon service, called from the server (no key needed). Please keep to its fair use.
- Chat locations are exact and only sent when you tap and confirm. Live sharing updates only while the sharer keeps the chat open.

## Pincode
Pincode is required. It is looked up through India Post's free API (area, city) and the map service (position), and filled in
for you. If you use "Use my location" or search an area, the pincode is filled in when it is known; otherwise type it.
