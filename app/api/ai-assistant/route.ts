import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

interface ChatMessage {
  role: string;
  content: string;
}

interface RequestBody {
  systemPrompt?: string;
  messages?: ChatMessage[];
}

const MODEL_NAME = "gemini-1.5-flash";

function toGeminiContents(messages: ChatMessage[]) {
  const filtered = messages.filter(
    (m) =>
      (m.role === "user" || m.role === "assistant") &&
      typeof m.content === "string" &&
      m.content.trim().length > 0
  );

  return filtered.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
}

function toFallbackPrompt(systemPrompt: string, messages: ChatMessage[]): string {
  const history = messages
    .filter((m) => (m.role === "user" || m.role === "assistant") && m.content?.trim())
    .map((m) => `${m.role === "assistant" ? "Assistant" : "User"}: ${m.content}`)
    .join("\n");

  return `${systemPrompt ? `${systemPrompt}\n\n` : ""}${history}\nAssistant:`;
}

function mapProviderErrorToStatus(details: string): number {
  const msg = details.toLowerCase();

  if (
    msg.includes("api key") ||
    msg.includes("permission denied") ||
    msg.includes("unauthorized") ||
    msg.includes("forbidden") ||
    msg.includes("invalid api key") ||
    msg.includes("authentication")
  ) {
    return 401;
  }

  if (
    msg.includes("quota") ||
    msg.includes("rate limit") ||
    msg.includes("resource exhausted") ||
    msg.includes("too many requests")
  ) {
    return 429;
  }

  if (
    msg.includes("network") ||
    msg.includes("fetch failed") ||
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("unavailable") ||
    msg.includes("econn") ||
    msg.includes("enotfound") ||
    msg.includes("eai_again")
  ) {
    return 503;
  }

  return 502;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RequestBody;
    const systemPrompt = (body?.systemPrompt ?? "").trim();
    const messages = body?.messages ?? [];

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Invalid request: messages array is required." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Missing GEMINI_API_KEY in environment variables.",
          details:
            "Set GEMINI_API_KEY in .env.local, then restart the Next.js server.",
        },
        { status: 500 }
      );
    }

    const contents = toGeminiContents(messages);
    if (contents.length === 0) {
      return NextResponse.json(
        { error: "No valid chat messages provided." },
        { status: 400 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      ...(systemPrompt ? { systemInstruction: systemPrompt } : {}),
    });

    let content = "";

    try {
      const result = await model.generateContent({
        contents,
        generationConfig: {
          temperature: 0.6,
          topP: 0.9,
          maxOutputTokens: 1200,
        },
      });

      content = result.response.text()?.trim() ?? "";
    } catch (primaryError) {
      const primaryDetails =
        primaryError instanceof Error ? primaryError.message : "Unknown provider error";
      const primaryStatus = mapProviderErrorToStatus(primaryDetails);

      if (primaryStatus !== 503) {
        return NextResponse.json(
          {
            error: "Failed to get response from Gemini provider.",
            details: primaryDetails,
          },
          { status: primaryStatus }
        );
      }

      try {
        const fallbackPrompt = toFallbackPrompt(systemPrompt, messages);
        const fallbackResult = await model.generateContent(fallbackPrompt);
        content = fallbackResult.response.text()?.trim() ?? "";
      } catch (fallbackError) {
        const fallbackDetails =
          fallbackError instanceof Error ? fallbackError.message : "Unknown provider error";
        const fallbackStatus = mapProviderErrorToStatus(fallbackDetails);

        return NextResponse.json(
          {
            error: "Failed to get response from Gemini provider.",
            details: fallbackDetails,
          },
          { status: fallbackStatus }
        );
      }
    }

    if (!content) {
      return NextResponse.json(
        {
          error: "Gemini returned an empty response.",
          details:
            "Provider returned no text content. Try rephrasing the prompt or sending a shorter message.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        content,
        model: MODEL_NAME,
      },
      { status: 200 }
    );
  } catch (error) {
    const details = error instanceof Error ? error.message : "Unknown server error";

    return NextResponse.json(
      {
        error: "Internal server error.",
        details,
      },
      { status: 500 }
    );
  }
}
