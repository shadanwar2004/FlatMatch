# Database guide

## What gets saved
| Collection | What's in it |
|---|---|
| `users` | name, email, password (encrypted with bcrypt), profile and habits |
| `swipes` | who liked or passed whom |
| `matches` | pairs who liked each other |
| `messages` | every chat message |

You don't create these. The app creates them by itself the first time it saves something.

## Part A: see your data on your laptop (2 minutes)
1. Install MongoDB Compass if you don't have it: https://www.mongodb.com/try/download/compass
2. Open it and connect to `mongodb://127.0.0.1:27017`
3. Open `flatmate_finder`. You'll see `users`, `messages` and so on.
4. Sign up in the app, press refresh in Compass, and the new user is there.

## Part B: online database for real users (10 minutes)
Your laptop's database is only on your laptop. Real users need one that is always on: MongoDB Atlas, free.

1. Go to https://www.mongodb.com/atlas and sign up with Google.
2. **Create a cluster** > choose **Free** > provider AWS, region **Mumbai** if offered > Create.
3. It asks for a **database user**. Username `flatmatch`, password: a strong one, letters and numbers only. Save it somewhere. > Create Database User.
4. **Network Access** > Add IP Address > **Allow access from anywhere** > Confirm.
5. **Clusters** > **Connect** > **Drivers** > copy the string. It looks like:
   `mongodb+srv://flatmatch:<db_password>@cluster0.ab1cd.mongodb.net/?retryWrites=true&w=majority`
6. Make two changes to it: put your password in place of `<db_password>` (remove the `< >`), and type `flatmatch` between `/` and `?`:
   `mongodb+srv://flatmatch:MyPass123@cluster0.ab1cd.mongodb.net/flatmatch?retryWrites=true&w=majority`
7. That is your `MONGO_URI`. You'll paste it into Render when we host (see DEPLOY.md).
8. To see real users later: Atlas > Clusters > **Browse Collections** (may be called Data Explorer).

Don't share that string or push it to GitHub. It contains your password.
Don't run `npm run seed` against it. That creates accounts with password 123456.

## Part C: forgot-password emails (when hosted)
On your laptop there is nothing to set up: click Forgot password and the link prints in the `server` terminal.

Online, the app has to send a real email. Render's free plan blocks Gmail/SMTP, so it uses Brevo (free):
1. Sign up at https://www.brevo.com
2. **Senders**: add your email address and verify it.
3. **SMTP & API > API Keys**: create a key.
4. **Security > Authorized IPs**: if blocking of unknown IPs is on for API keys, turn it off. Render's IP is not one Brevo knows.
5. In Render > Environment, add:
   - `BREVO_API_KEY` = the key
   - `MAIL_FROM` = the email you verified
   - `APP_URL` = your app's link, e.g. `https://flatmatch.onrender.com`

Mail sent from a free Gmail address often lands in spam. A domain of your own fixes that later.
