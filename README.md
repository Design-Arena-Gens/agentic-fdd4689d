# n8n Video Grabber Bot

Chat-oriented interface that lets you trigger an n8n workflow specialized in collecting videos. Built with Next.js so it can be deployed straight to Vercel.

## Local Development

- Install dependencies: `npm install`
- Copy `.env.example` to `.env.local` and set `N8N_WEBHOOK_URL` to the HTTPS endpoint of your workflow (e.g. a webhook trigger or HTTP Request node output).
- Run the dev server: `npm run dev`
- Open `http://localhost:3000`

If the environment variable is absent, the UI stays functional and serves mock video data so you can iterate on the interface without a live workflow.

## How It Works

1. Users describe the videos they want inside the chat UI.
2. The app POSTs the message plus running conversation to `/api/chat`.
3. The API route forwards the payload to `N8N_WEBHOOK_URL`.
4. The workflow should answer with JSON shaped like:

```json
{
  "reply": "Here are the clips you asked for!",
  "videos": [
    {
      "title": "Sample clip",
      "url": "https://example.com/video.mp4",
      "description": "Why it is relevant",
      "thumbnail": "https://example.com/thumb.jpg"
    }
  ]
}
```

Any other keys in the response are bubbled back under `raw` for debugging.

## Deployment

Deploy directly to Vercel:

```bash
npm run build
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-fdd4689d
```

Remember to add `N8N_WEBHOOK_URL` as an environment variable in your Vercel project settings.
