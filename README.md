# Kharcha 💰 (MERN – Netlify + MongoDB Atlas)

Personal expense tracker: accounts, income/expense/transfer, udhaar & salary ("lena hai"), history filters, themes.

**Stack:** MongoDB Atlas · Express (Netlify Function) · React (Vite) · Node.js

```
kharcha/
├─ client/                 React frontend (Vite)
├─ server/                 Express app (routes, models, db)
├─ netlify/functions/api.js   Express ko Netlify Function bana deta hai
├─ netlify.toml            build + /api redirect
└─ .env.example
```

---

## 1) MongoDB Atlas setup (2 min)

1. https://cloud.mongodb.com → free **M0** cluster banayein.
2. **Database Access** → *Add New Database User* → username/password likhein (password yaad rakhein).
3. **Network Access** → *Add IP Address* → **Allow access from anywhere (0.0.0.0/0)**. (Netlify ka IP fixed nahi hota, is liye zaroori hai.)
4. **Database → Connect → Drivers** se connection string copy karein. Aisi hogi:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
   Is mein `.net/` ke baad **`kharcha`** likh dein:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/kharcha?retryWrites=true&w=majority`
   (Password mein `@` ya `#` jaisa special character ho to usay URL-encode karein, e.g. `@` → `%40`.)

## 2) GitHub par push

```bash
cd kharcha
git init
git add .
git commit -m "Kharcha MERN app"
git branch -M main
git remote add origin https://github.com/<username>/kharcha.git
git push -u origin main
```
`.env` file git mein nahi jati (`.gitignore` mein hai) – sirf `.env.example` jati hai.

## 3) Netlify par deploy

1. https://app.netlify.com → **Add new site → Import an existing project → GitHub** → `kharcha` repo chunein.
2. Build settings `netlify.toml` se khud aa jati hain (build: `npm run build`, publish: `client/dist`, functions: `netlify/functions`). Kuch change na karein.
3. **Site configuration → Environment variables** mein 2 variables add karein:

   | Key | Value |
   |---|---|
   | `MONGODB_URI` | Atlas ki connection string (upar step 1.4) |
   | `JWT_SECRET` | koi bhi lamba random text (e.g. 40+ characters) |

4. **Deploy site**. Variables add karne ke baad agar deploy pehle ho chuka ho to *Deploys → Trigger deploy → Clear cache and deploy site* karein.
5. Site khol kar **Sign up** karein – aap ko 3 default accounts (Wallet, Bank, JazzCash) mil jayenge.

Check: `https://<your-site>.netlify.app/api/health` → `{"ok":true}`

## Local par chalana

```bash
npm install
npm --prefix client install
cp .env.example .env        # MONGODB_URI aur JWT_SECRET bharein
npm run dev                 # API :5000, React :5173
```
Browser mein http://localhost:5173 kholein (Vite `/api` ko khud :5000 par bhejta hai).

## API (sab `/api` ke neeche)

| Method | Path | Kaam |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | signup / login (JWT) |
| PUT | `/auth/profile`, `/auth/password` | profile, theme, password |
| POST | `/auth/delete` | account delete |
| GET | `/data` | user + accounts + transactions + receivables |
| POST / PUT | `/accounts`, `/accounts/:id` | naya account, rename, set balance |
| POST / DELETE | `/transactions`, `/transactions/:id` | add / delete |
| POST | `/transactions/delete-many` | history delete (`ids` ya saari) |
| POST / DELETE | `/receivables`, `/receivables/:id` | udhaar/salary add, delete |
| POST | `/receivables/:id/receive` | "Mil gaye" → income transaction banata hai |

## Common masail

- **Login par "Server error"** → Netlify mein `MONGODB_URI` / `JWT_SECRET` check karein, phir clear-cache deploy.
- **"MongoDB connect nahi hua"** → Atlas Network Access mein `0.0.0.0/0` hai? Password sahi (URL-encoded) hai?
- **Page refresh par 404** → `netlify.toml` repo ki root mein honi chahiye (hai).
