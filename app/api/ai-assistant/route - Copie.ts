import { NextResponse } from "next/server";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface RequestBody {
  systemPrompt?: string;
  messages?: ChatMessage[];
}

interface GeminiCandidatePart {
  text?: string;
}

interface GeminiCandidateContent {
  parts?: GeminiCandidatePart[];
}

interface GeminiCandidate {
  content?: GeminiCandidateContent;
}

interface GeminiErrorPayload {
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

interface GeminiResponse {
  candidates?: GeminiCandidate[];
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GEMINI_API_KEY in server environment." },
        { status: 500 }
      );
    }

    const body = (await request.json()) as RequestBody;
    const systemPrompt = (body.systemPrompt ?? "").trim();
    const messages = Array.isArray(body.messages) ? body.messages : [];

    if (!systemPrompt || messages.length === 0) {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const transcript = messages
      .map((message) => `${message.role.toUpperCase()}: ${message.content}`)
      .join("\n");

    const prompt = `${systemPrompt}\n\nConversation:\n${transcript}\n\nRespond as the assistant only.`;

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 900,
          },
        }),
      }
    );

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();
      let providerMessage = errorText;

      try {
        const parsed = JSON.parse(errorText) as GeminiErrorPayload;
        providerMessage =
          parsed.error?.message ??
          parsed.error?.status ??
          errorText;
      } catch {
        // keep raw text
      }

      return NextResponse.json(
        {
          error: `Upstream Gemini error: ${geminiResponse.status}`,
          details: providerMessage,
        },
        { status: 502 }
      );
    }

    const data = (await geminiResponse.json()) as GeminiResponse;
    const content =
      data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim() ?? "";

    if (!content) {
      return NextResponse.json(
        { error: "Empty AI response from Gemini." },
        { status: 502 }
      );
    }

    return NextResponse.json({ content }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error while calling AI provider." },
      { status: 500 }
    );
  }
}
