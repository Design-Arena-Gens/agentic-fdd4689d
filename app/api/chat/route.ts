import { NextResponse } from "next/server";

type ConversationEntry = {
  role: "user" | "assistant";
  content: string;
};

type VideoItem = {
  title: string;
  url: string;
  description?: string;
  thumbnail?: string;
  [key: string]: unknown;
};

const fallbackVideos: VideoItem[] = [
  {
    title: "City Drone Flyover",
    url: "https://samplelib.com/lib/preview/mp4/sample-5s.mp4",
    description: "Placeholder footage to demonstrate video payloads.",
    thumbnail:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=640&q=80"
  },
  {
    title: "Ocean Aerial Shot",
    url: "https://samplelib.com/lib/preview/mp4/sample-10s.mp4",
    description: "Add your workflow to replace this with real results.",
    thumbnail:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=640&q=80"
  }
];

export async function POST(request: Request) {
  try {
    const { message, conversation } = (await request.json()) as {
      message: string;
      conversation?: ConversationEntry[];
    };

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Missing message input." },
        { status: 400 }
      );
    }

    const webhookUrl = process.env.N8N_WEBHOOK_URL;

    if (!webhookUrl) {
      return NextResponse.json({
        reply:
          "n8n webhook not configured yet. Set the N8N_WEBHOOK_URL env var to connect your workflow.",
        videos: fallbackVideos
      });
    }

    const upstreamResponse = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        message,
        conversation
      }),
      cache: "no-store"
    });

    if (!upstreamResponse.ok) {
      const text = await upstreamResponse.text();
      throw new Error(
        `n8n workflow returned ${upstreamResponse.status}: ${text}`
      );
    }

    const data = (await upstreamResponse.json()) as {
      reply?: string;
      videos?: VideoItem[];
      [key: string]: unknown;
    };

    return NextResponse.json({
      reply:
        typeof data.reply === "string"
          ? data.reply
          : "Workflow completed without a message.",
      videos: Array.isArray(data.videos) ? data.videos : undefined,
      raw: data
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to execute n8n workflow.",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}
