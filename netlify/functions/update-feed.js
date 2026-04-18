// Netlify serverless function — writes feed.xml to GitHub
// Triggered every time a post is added in the UI

const GITHUB_API = 'https://api.github.com';

function esc(s) {
  if (!s) return '';
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function generateXML(posts, siteUrl) {
  const now = new Date().toUTCString();
  const items = posts.map(p => {
    const pubDate = new Date(p.date).toUTCString();
    const link = p.link || siteUrl;
    const fullContent = [p.desc, p.hashtags, p.emojis].filter(Boolean).join('\n\n');
    const enc = p.img ? `\n    <enclosure url="${esc(p.img)}" type="image/jpeg" length="0" />` : '';
    const cat = p.category ? `\n    <category>${esc(p.category)}</category>` : '';
    const actionUrl = p.actionUrl ? `\n    <actionUrl>${esc(p.actionUrl)}</actionUrl>` : '';
    const actionType = p.actionType ? `\n    <actionType>${esc(p.actionType)}</actionType>` : '';
    return `  <item>
    <title>${esc(p.title)}</title>
    <description>${esc(p.desc)}</description>
    <content:encoded><![CDATA[${fullContent}]]></content:encoded>
    <link>${esc(link)}</link>
    <pubDate>${pubDate}</pubDate>${cat}${actionUrl}${actionType}${enc}
    <guid isPermaLink="false">${p.id}</guid>
  </item>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Content Queue</title>
    <link>${siteUrl}</link>
    <description>Automated content pipeline — Build With Bee</description>
    <lastBuildDate>${now}</lastBuildDate>
${items}
  </channel>
</rss>`;
}

exports.handler = async (event) => {
  // only allow POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' };
  }

  const token = process.env.GITHUB_TOKEN;
  const user  = process.env.GITHUB_USER;
  const repo  = process.env.GITHUB_REPO;

  if (!token || !user || !repo) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Missing GitHub env vars. Check Netlify environment variables.' })
    };
  }

  let posts;
  try {
    const body = JSON.parse(event.body);
    posts = body.posts || [];
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON body' }) };
  }

  const siteUrl = `https://${user}.github.io/${repo}`;
  const xml = generateXML(posts, siteUrl);
  const content = Buffer.from(xml).toString('base64');
  const filePath = 'feed.xml';
  const apiUrl = `${GITHUB_API}/repos/${user}/${repo}/contents/${filePath}`;

  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };

  // get current SHA so we can update (not create duplicate)
  let sha = null;
  try {
    const getRes = await fetch(apiUrl, { headers });
    if (getRes.ok) {
      const data = await getRes.json();
      sha = data.sha;
    }
  } catch (e) {
    // file doesn't exist yet — that's fine, we'll create it
  }

  const payload = {
    message: `Update feed.xml — ${new Date().toISOString()}`,
    content,
    ...(sha ? { sha } : {})
  };

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload)
  });

  if (!putRes.ok) {
    const err = await putRes.text();
    return {
      statusCode: 502,
      body: JSON.stringify({ error: 'GitHub API error', detail: err })
    };
  }

  return {
    statusCode: 200,
    body: JSON.stringify({ ok: true, message: 'feed.xml updated on GitHub' })
  };
};
