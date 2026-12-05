# Medicare

Medicare is a small clinic dashboard for keeping track of patients, appointments, doctors, attendance, and the waiting queue.

## Run it locally

You'll need Node.js and npm installed.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. To make a production build, run `npm run build`, then start it with `npm start`.

## Using the dashboard

The public page has clinic information and appointment booking. The admin area is used to manage patient and doctor records, appointments, attendance, and queue check-ins. Excel exports are available from the data pages; queue exports can be filtered through a selected date.

Clinic data is stored in the browser, so it stays with that browser rather than syncing between computers. Download an Excel file when you need a separate copy of the records.

## Deploying to Vercel

Staff login requires server-side environment variables. They are not included in Git because `.env.local` is ignored.

In the Vercel project, open **Settings > Environment Variables** and add these variables for Production:

- `SESSION_SECRET`: a random string of at least 32 characters
- `ADMIN_USERNAME`: the staff username
- `ADMIN_PASSWORD_HASH`: an `scrypt$...` password hash

Copy the values from `.env.local` for `CITYCARE`'s existing credentials, or generate a new hash with the command below. When adding `ADMIN_PASSWORD_HASH` in Vercel, use the raw `scrypt$...` value without the quotes or backslash escapes used in `.env.local`:

```bash
node -e "require('node:crypto').scrypt('YOUR_PASSWORD','YOUR_SALT',64,(error,key)=>{if(error)throw error;console.log('scrypt$YOUR_SALT$'+key.toString('hex'))})"
```

Replace `YOUR_SALT` with a secure random hexadecimal string. Then redeploy the project. The login action will not work until all three variables are configured.
