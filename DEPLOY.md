# Put FlatMatch online (free)

One Render web service runs both the backend and the frontend. MongoDB Atlas holds the data.

## 1. Database: MongoDB Atlas
1. Sign up at https://www.mongodb.com/atlas and create a **Free** cluster (pick Mumbai if offered).
2. **Database Access**: add a database user with a strong password (letters and numbers only keeps the URL simple).
3. **Network Access**: Add IP Address > Allow access from anywhere (`0.0.0.0/0`). Simplest for Render; your strong password is what protects the database.
4. **Connect > Drivers**: copy the connection string. Put your password in it and add the database name before the `?`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/flatmatch?retryWrites=true&w=majority`

## 2. Code: GitHub
1. Open the project folder in VS Code (the one that contains `client`, `server` and `package.json`).
2. Source Control icon (left bar) > **Publish to GitHub** > choose **private**.
3. On github.com, check that there is NO `server/.env` file in the repo. `.gitignore` should keep it out.

## 3. Hosting: Render
1. Sign up at https://render.com with GitHub.
2. **New > Web Service** > select your repo.
3. Settings:

| Field | Value |
|---|---|
| Language | Node |
| Region | Singapore (closest to India) |
| Root Directory | leave empty |
| Build Command | `npm run build` |
| Start Command | `npm start` |
| Instance Type | Free |

4. Environment variables:

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | your Atlas string from step 1 |
| `JWT_SECRET` | a long random text (Render has a Generate button) |
| `DEMO_PROFILES` | `true` |

Do not add `PORT`. Render sets it.

5. **Deploy**. When it says Live, open the `https://....onrender.com` link.

## 4. Check it
Sign up as two people (one normal window, one incognito), same city, complete both profiles,
like each other. You should get a match and be able to chat.

## Later
- **Update the app:** commit and push from VS Code. Render redeploys.
- **Remove demo profiles:** set `DEMO_PROFILES` to `false` in Render and save. They are deleted on restart, with their swipes and chats.
- **Never run `npm run seed` against the Atlas database.** It creates accounts with password 123456. It's for your laptop only.

## If it fails
- `Startup failed` / server selection error in Render logs: wrong password in `MONGO_URI`, or Network Access not set.
- `bad auth`: database user or password is wrong.
- First visit takes about a minute: normal, the free instance sleeps after 15 minutes without traffic.


## Admin panel and emails (added later)
Add these in Render, Environment, before you invite real users:

| Name | Value |
|---|---|
| `ADMIN_EMAIL` | the email you will log in to the admin panel with |
| `ADMIN_PASSWORD` | a strong password, 10+ characters (if missing or short, the admin panel stays switched off online) |
| `BREVO_API_KEY`, `MAIL_FROM`, `APP_URL` | see BREVO.md |

Open `https://your-site/admin` and log in. To change the admin login later, change the two values in Render and save. The old login stops working.
On your laptop the admin login is `admin@flatmatch.com` / `Admin@12345`.
