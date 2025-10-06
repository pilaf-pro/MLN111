import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

// Khởi tạo Gemini AI
const ai = new GoogleGenAI({});

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text) {
      return NextResponse.json(
        { error: "Text không được để trống" },
        { status: 400 }
      );
    }

    // Kiểm tra API key
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "API key chưa được cấu hình" },
        { status: 500 }
      );
    }

    try {
      // Gửi request đến Gemini TTS
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: text }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: "Kore", // Giọng nữ, phù hợp với tiếng Việt
              },
            },
          },
        },
      });

      const audioData =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!audioData) {
        throw new Error("Không thể tạo audio");
      }

      // Chuyển đổi base64 thành buffer
      const audioBuffer = Buffer.from(audioData, "base64");

      // Trả về audio data với proper headers
      return new Response(audioBuffer, {
        headers: {
          "Content-Type": "audio/mpeg", // Thay đổi từ audio/wav thành audio/mpeg
          "Content-Length": audioBuffer.length.toString(),
          "Cache-Control": "no-cache",
          "Accept-Ranges": "bytes",
        },
      });
    } catch (error) {
      console.error("Gemini TTS Error:", error);

      // Fallback - return error response
      return NextResponse.json(
        { error: "Không thể tạo giọng nói. Hãy thử lại!" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("TTS API Error:", error);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi không mong muốn" },
      { status: 500 }
    );
  }
}
