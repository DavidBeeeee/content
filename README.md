# Content Queue

Automated RSS content pipeline for HelloWoofy — Build With Bee.

Add posts in the UI → feed.xml updates automatically on GitHub → Netlify redeploys → HelloWoofy picks it up. No manual uploads ever.

---

## Files

```
content-queue/
├── index.html                      # The content queue UI
├── feed.xml                        # Your RSS feed (auto-updated)
├── netlify.toml                    # Netlify config
├── README.md                       # This file
└── netlify/
    └── functions/
        └── update-feed.js          # Serverless function that writes feed.xml to GitHub
```

---

## Setup (one time)

### 1. Create a GitHub repo

Create a new public repo named `content-queue` (or whatever you like) at github.com.

### 2. Upload these files

Drag and drop all files into the repo via the GitHub web interface, or use GitHub Desktop.

### 3. Create a GitHub personal access token

1. Go to github.com → Settings → Developer Settings → Personal Access Tokens → Fine-grained tokens
2. Click "Generate new token"
3. Set expiration (1 year is fine)
4. Under "Repository access" choose "Only select repositories" and pick your content-queue repo
5. Under "Permissions → Repository permissions" set **Contents** to **Read and Write**
6. Generate and copy the token (starts with `ghp_`)

### 4. Connect Netlify

1. Go to netlify.com → "Add new site" → "Import an existing project" → "Deploy with GitHub"
2. Authorize Netlify to access your GitHub
3. Select your `content-queue` repo
4. Netlify auto-detects `netlify.toml` — just click Deploy

### 5. Add environment variables to Netlify

In Netlify: Site settings → Environment variables → Add a variable

Add these three:

| Key | Value |
|-----|-------|
| `GITHUB_TOKEN` | Your personal access token from step 3 |
| `GITHUB_USER` | Your GitHub username |
| `GITHUB_REPO` | Your repo name (e.g. `content-queue`) |

Then trigger a redeploy: Deploys → Trigger deploy → Deploy site.

### 6. Configure the UI

Open your Netlify URL, go to the Setup tab, and enter your GitHub username, repo name, and token. These are stored only in your browser.

### 7. Point HelloWoofy at your feed

In HelloWoofy: Library → RSS → Manage RSS → Add RSS feed

Your feed URL: `https://your-netlify-site.netlify.app/feed.xml`

Done. Every post you add now flows automatically to HelloWoofy.

---

## How it works

1. You add a post in the UI
2. The UI calls the Netlify serverless function (`/.netlify/functions/update-feed`)
3. The function generates a new `feed.xml` and commits it to your GitHub repo via the GitHub API
4. Netlify detects the commit and redeploys (takes about 30 seconds)
5. HelloWoofy polls your feed URL and picks up the new post (usually within an hour)

---

## Adding categories

Edit the `<select id="post-category">` dropdown in `index.html` to match your HelloWoofy library categories exactly.

Current categories:
- Ancient Cosmic
- CoMM
