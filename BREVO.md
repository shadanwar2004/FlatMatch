# Set up Brevo (so emails reach real inboxes)

FlatMatch sends two emails: **confirm your email** (on sign-up) and **reset your password**.
Render's free plan blocks normal email (SMTP), so we send through Brevo's web API. Brevo's free plan allows 300 emails a day.

## 1. Create the Brevo account
1. Go to https://www.brevo.com and click **Sign up free**. Confirm your email and fill in the company details (any name is fine).

## 2. Add a sender
1. In Brevo open **Senders, domains & dedicated IPs** (top-right menu) then **Senders** then **Add a sender**.
2. Name: `FlatMatch`. Email: the address emails should come from. Brevo emails you a code. Enter it to verify the sender.

**Important, about Gmail addresses:** Brevo says mail sent from a free address such as `@gmail.com` is rejected or goes to spam, so it swaps in its own address as a stopgap.
- For testing with friends a Gmail sender works, but some emails may land in spam.
- For real users, use an address on your own domain (for example `noreply@yourdomain.com`) and authenticate the domain in Brevo (**Senders, domains & dedicated IPs** then **Domains**, add the DNS records Brevo shows). That is what makes emails reach the inbox.

## 3. Create an API key
1. Top-right menu, **SMTP & API**, tab **API keys**, **Generate a new API key**. Name it `flatmatch`.
2. Copy the key (starts with `xkeysib-`). It is shown only once.
3. If Brevo asks you to activate transactional email or "authorised IPs", activate it, and in **Security** then **Authorised IPs** deactivate IP blocking (Render's IP changes).

## 4. Put it into Render
Render dashboard, your service, **Environment**, add:

| Name | Value |
|---|---|
| `BREVO_API_KEY` | the `xkeysib-...` key |
| `MAIL_FROM` | the sender email from step 2 (exactly the same) |
| `APP_URL` | your live address, e.g. `https://flatmatch.onrender.com` (no slash at the end) |

Save. Render restarts the app.

## 5. Test it
1. Sign up on your live site with a real email. The confirmation email should arrive in a minute (check spam).
2. Try **Forgot password** on the login page.
3. If nothing arrives: Render, **Logs**, look for `Verification email failed: Brevo 401` (wrong key / IP blocking) or `Brevo 400` (sender not verified, `MAIL_FROM` differs from the verified sender). Brevo also shows every send under **Transactional** then **Logs**.

## On your laptop
You don't need Brevo. With no `BREVO_API_KEY` the email text, including the link, is printed in the terminal where the server runs. Copy the link into the browser.
