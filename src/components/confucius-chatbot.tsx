"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageCircle,
  Send,
  X,
  Bot,
  User,
  Loader2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Message {
  id: string;
  type: "user" | "bot";
  content: string;
  timestamp: Date;
}

export function ConfuciusChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      type: "bot",
      content:
        "Xin chào! Tôi là trợ lý AI chuyên về Khổng Tử. Bạn có thể hỏi tôi bất cứ điều gì về cuộc đời, triết học, giáo lý của ngài. Hãy bắt đầu câu hỏi nhé! 🏛️\n\nBạn có thể gõ tin nhắn hoặc nhấn nút mic để nói trực tiếp! 🎤",
      timestamp: new Date(),
    },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isVoiceSupported, setIsVoiceSupported] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [permissionError, setPermissionError] = useState("");
  const [isSpeakingEnabled, setIsSpeakingEnabled] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [wasVoiceInput, setWasVoiceInput] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Khởi tạo Speech Recognition
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        setIsVoiceSupported(true);
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = "vi-VN"; // Vietnamese
        recognition.maxAlternatives = 1;

        // Thêm các settings bổ sung cho tiếng Việt
        try {
          // Không set grammars vì có thể gây lỗi
          if ("serviceURI" in recognition) {
            // Chỉ set nếu browser hỗ trợ
          }
        } catch (error) {
          console.warn(
            "Some speech recognition settings not supported:",
            error
          );
        }

        recognition.onstart = () => {
          setIsListening(true);
          setVoiceTranscript("");
          setPermissionError("");
          console.log("🎤 Bắt đầu nghe...");
        };

        recognition.onresult = (event: any) => {
          console.log("Speech recognition event:", event);
          let interimTranscript = "";
          let finalTranscript = "";

          try {
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const result = event.results[i];
              if (result && result.length > 0 && result[0].transcript) {
                const transcript = result[0].transcript;
                if (result.isFinal) {
                  finalTranscript += transcript;
                } else {
                  interimTranscript += transcript;
                }
              }
            }

            // Hiển thị transcript tạm thời (chỉ khi có giá trị hợp lệ)
            const displayTranscript = finalTranscript || interimTranscript;
            if (displayTranscript && displayTranscript.trim() !== "undefined") {
              setVoiceTranscript(displayTranscript);
            }

            // Khi có kết quả cuối cùng
            if (
              finalTranscript &&
              finalTranscript.trim() &&
              finalTranscript.trim() !== "undefined"
            ) {
              console.log("🗣️ Nhận diện được:", finalTranscript);
              setInputMessage(finalTranscript.trim());
              setVoiceTranscript("");
              setWasVoiceInput(true); // Đánh dấu là voice input

              // Tự động gửi tin nhắn sau 1.5 giây
              setTimeout(() => {
                if (finalTranscript.trim() && !isLoading) {
                  sendMessage(finalTranscript.trim());
                }
              }, 1500);
            }
          } catch (error) {
            console.error("Error processing speech results:", error);
            setVoiceTranscript("");
          }
        };

        recognition.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          setIsListening(false);
          setVoiceTranscript("");

          let errorMsg = "";
          switch (event.error) {
            case "not-allowed":
              errorMsg = "❌ Vui lòng cấp quyền microphone cho trình duyệt";
              break;
            case "no-speech":
              errorMsg = "🔇 Không nghe thấy giọng nói. Hãy thử lại!";
              break;
            case "network":
              errorMsg = "🌐 Lỗi kết nối mạng. Kiểm tra internet!";
              break;
            default:
              errorMsg = `⚠️ Lỗi nhận diện giọng nói: ${event.error}`;
          }
          setPermissionError(errorMsg);

          // Xóa lỗi sau 3 giây
          setTimeout(() => setPermissionError(""), 3000);
        };

        recognition.onend = () => {
          setIsListening(false);
          setVoiceTranscript("");
          console.log("🛑 Kết thúc nghe");
        };

        recognitionRef.current = recognition;
      } else {
        setPermissionError("❌ Trình duyệt không hỗ trợ nhận diện giọng nói");
      }
    }
  }, [isLoading]);

  // Text-to-Speech function using Web Speech API
  const speakText = async (text: string) => {
    if (!text || !isSpeakingEnabled) {
      console.log("🔇 TTS skipped - no text or speaker disabled");
      return;
    }

    // Check if browser supports Speech Synthesis
    if (!("speechSynthesis" in window)) {
      console.error("Browser doesn't support Speech Synthesis");
      setPermissionError("🔊 Trình duyệt không hỗ trợ phát âm thanh");
      setTimeout(() => setPermissionError(""), 3000);
      return;
    }

    try {
      setIsPlayingAudio(true);
      console.log(
        "🔊 Starting Web Speech TTS for:",
        text.substring(0, 100) + "..."
      );

      // Stop any ongoing speech
      window.speechSynthesis.cancel();

      // Clean text - remove markdown and emojis
      const cleanText = text
        .replace(/\*\*(.*?)\*\*/g, "$1") // Remove **bold**
        .replace(/\*(.*?)\*/g, "$1") // Remove *italic*
        .replace(/#{1,6}\s/g, "") // Remove markdown headers
        .replace(/```[\s\S]*?```/g, "") // Remove code blocks
        .replace(/`([^`]+)`/g, "$1") // Remove inline code
        .replace(/[-•]\s/g, "") // Remove bullet points
        .replace(/\d+\.\s/g, "") // Remove numbered lists
        .replace(/[🏛️🎤📚🤔🙏⚠️❌🔇🌐🔴🎯✨🚀🤖👨‍🏫]/g, "") // Remove emojis
        .replace(/\n+/g, " ") // Replace newlines with spaces
        .replace(/\s+/g, " ") // Normalize spaces
        .trim();

      if (!cleanText || cleanText.length < 3) {
        console.log("🔇 TTS skipped - text too short after cleaning");
        setIsPlayingAudio(false);
        return;
      }

      console.log("🔊 Cleaned text for Web Speech TTS:", cleanText);

      // Create speech utterance
      const utterance = new SpeechSynthesisUtterance(cleanText);

      // Configure voice settings
      utterance.lang = "vi-VN"; // Vietnamese
      utterance.rate = 0.9; // Slightly slower for clarity
      utterance.pitch = 1.0; // Normal pitch
      utterance.volume = 1.0; // Full volume

      // Function to load voices (they might not be loaded immediately)
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();

        // Try to find a Vietnamese voice first
        let vietnameseVoice = voices.find(
          (voice) => voice.lang.includes("vi") || voice.lang.includes("VN")
        );

        // If no Vietnamese voice, try other suitable voices
        if (!vietnameseVoice) {
          vietnameseVoice = voices.find(
            (voice) =>
              voice.lang.includes("en-US") || voice.lang.includes("en-GB")
          );
        }

        // Use default if nothing specific found
        if (!vietnameseVoice && voices.length > 0) {
          vietnameseVoice = voices[0];
        }

        if (vietnameseVoice) {
          utterance.voice = vietnameseVoice;
          console.log(
            "🔊 Using voice:",
            vietnameseVoice.name,
            vietnameseVoice.lang
          );
        }
      };

      // Try to load voices immediately
      loadVoices();

      // If voices aren't loaded yet, wait for them
      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = () => {
          loadVoices();
        };
      }

      // Event handlers
      utterance.onstart = () => {
        console.log("🔊 Web Speech TTS started");
      };

      utterance.onend = () => {
        console.log("🔊 Web Speech TTS ended");
        setIsPlayingAudio(false);
      };

      utterance.onerror = (event) => {
        console.error("Web Speech TTS error:", event.error);
        setIsPlayingAudio(false);
        let errorMsg = "🔊 Lỗi phát âm thanh: " + event.error;
        setPermissionError(errorMsg);
        setTimeout(() => setPermissionError(""), 3000);
      };

      utterance.onpause = () => {
        console.log("🔊 Web Speech TTS paused");
      };

      utterance.onresume = () => {
        console.log("🔊 Web Speech TTS resumed");
      };

      // Start speaking
      window.speechSynthesis.speak(utterance);
      console.log("🔊 Web Speech TTS started successfully");
    } catch (error) {
      console.error("TTS Error:", error);
      setIsPlayingAudio(false);
      setPermissionError("🔊 Không thể phát âm thanh.");
      setTimeout(() => setPermissionError(""), 3000);
    }
  };

  // Toggle speaking mode
  const toggleSpeaking = () => {
    const newState = !isSpeakingEnabled;
    setIsSpeakingEnabled(newState);

    // Dừng speech synthesis hiện tại nếu tắt speaker
    if (!newState && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
    }

    console.log("🔊 Speaker mode:", newState ? "ON" : "OFF");
  };

  // Bắt đầu/dừng voice input
  const toggleVoiceInput = async () => {
    if (!recognitionRef.current) {
      setPermissionError("❌ Chức năng voice chưa sẵn sàng");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      console.log("🛑 Dừng nghe...");
    } else {
      try {
        // Tự động bật speaker khi sử dụng voice input
        if (!isSpeakingEnabled) {
          setIsSpeakingEnabled(true);
          console.log("🔊 Auto-enabled speaker for voice input");
        }

        // Kiểm tra quyền microphone
        if (navigator.permissions) {
          const permission = await navigator.permissions.query({
            name: "microphone" as PermissionName,
          });
          if (permission.state === "denied") {
            setPermissionError(
              "❌ Vui lòng cấp quyền microphone và reload trang"
            );
            return;
          }
        }

        setPermissionError("");
        recognitionRef.current.start();
        console.log("🎤 Bắt đầu nghe...");
      } catch (error) {
        console.error("Error starting recognition:", error);
        setPermissionError("❌ Không thể bắt đầu nghe. Hãy thử lại!");
        setTimeout(() => setPermissionError(""), 3000);
      }
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Chỉ scroll khi gửi message mới, không scroll khi streaming
  const scrollToBottomOnNewMessage = () => {
    if (!isLoading) {
      scrollToBottom();
    }
  };

  const sendMessage = async (messageToSend?: string) => {
    const message = messageToSend || inputMessage;
    if (!message.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: message,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setVoiceTranscript("");

    // Track nếu đây là voice input để kích hoạt TTS sau
    const isVoiceInput = wasVoiceInput;
    setWasVoiceInput(false); // Reset flag

    setIsLoading(true);

    // Scroll xuống khi gửi message mới
    setTimeout(() => scrollToBottom(), 100);

    // Tạo bot message placeholder để streaming với hiệu ứng mượt mà
    const botMessageId = (Date.now() + 1).toString();
    const botMessage: Message = {
      id: botMessageId,
      type: "bot",
      content: "",
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, botMessage]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: message }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulatedContent = "";
      let isTypingEffect = false;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.trim()) {
              try {
                const data = JSON.parse(line);

                if (data.type === "chunk") {
                  accumulatedContent += data.content;
                  isTypingEffect = true;

                  // Ẩn loading ngay khi nhận được chunk đầu tiên
                  if (accumulatedContent.length > 0) {
                    setIsLoading(false);
                  }

                  // Cập nhật message với hiệu ứng typing mượt mà
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === botMessageId
                        ? { ...msg, content: accumulatedContent }
                        : msg
                    )
                  );

                  // Không tự động scroll khi đang streaming để người dùng có thể đọc
                } else if (data.type === "end") {
                  isTypingEffect = false;
                  // Scroll xuống khi kết thúc streaming
                  setTimeout(() => scrollToBottom(), 200);

                  // Tự động phát âm thanh CHỈ KHI là voice input và speaker enabled
                  console.log("TTS Check:", {
                    isVoiceInput,
                    isSpeakingEnabled,
                    hasContent: !!accumulatedContent,
                    contentLength: accumulatedContent.length,
                  });

                  if (isVoiceInput && isSpeakingEnabled && accumulatedContent) {
                    console.log("🎤➡️🔊 Voice input detected - will play TTS");
                    setTimeout(() => {
                      speakText(accumulatedContent);
                    }, 500); // Delay nhỏ để đảm bảo UI đã update
                  } else {
                    console.log(
                      "✍️ Text input - no TTS (isVoiceInput:",
                      isVoiceInput,
                      ", isSpeakingEnabled:",
                      isSpeakingEnabled,
                      ")"
                    );
                  }

                  break;
                }
              } catch (e) {
                console.warn("Failed to parse chunk:", line);
              }
            }
          }
        }
      }
    } catch (error) {
      console.error("Chat error:", error);
      // Xử lý lỗi với message thân thiện
      const errorContent =
        '⚠️ Xin lỗi, tôi gặp sự cố kỹ thuật. Như Khổng Tử đã nói: **"Tri chi vi tri chi, bất tri vi bất tri"** - Biết thì nói biết, không biết thì nói không biết. Hãy thử lại câu hỏi khác nhé! 🙏';

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === botMessageId ? { ...msg, content: errorContent } : msg
        )
      );
      // Scroll xuống sau khi hiển thị lỗi
      setTimeout(() => scrollToBottom(), 100);
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Format message content - BỎ FORMATTING PHỨC TẠP, CHỈ GIỮ CẤU TRÚC
  const formatMessageContent = (content: string) => {
    if (!content) return "";

    // Split content by lines và chỉ xử lý cấu trúc danh sách
    const lines = content.split("\n");

    return lines.map((line, index) => {
      const trimmedLine = line.trim();

      // Format danh sách - item (không format text bên trong)
      if (trimmedLine.startsWith("-") || trimmedLine.startsWith("•")) {
        const bulletContent = line.replace(/^[-•]\s*/, "");
        return (
          <div key={index} className="flex items-start space-x-2 my-1">
            <span className="text-blue-500 text-sm mt-0.5">•</span>
            <span className="whitespace-pre-wrap">{bulletContent}</span>
          </div>
        );
      }

      // Format số 1. 2. 3. (không format text bên trong)
      if (/^\d+\.\s/.test(trimmedLine)) {
        const match = trimmedLine.match(/^(\d+)\.\s(.*)/);
        if (match) {
          return (
            <div key={index} className="flex items-start space-x-2 my-1">
              <span className="text-blue-600 font-bold text-sm bg-blue-100 w-5 h-5 rounded-full flex items-center justify-center text-xs">
                {match[1]}
              </span>
              <span className="whitespace-pre-wrap">{match[2]}</span>
            </div>
          );
        }
      }

      // Format normal text - chỉ plain text
      return (
        <div key={index} className={index > 0 ? "mt-2" : ""}>
          <span className="whitespace-pre-wrap">{line}</span>
        </div>
      );
    });
  };

  const suggestedQuestions = [
    "Khổng Tử sinh năm nào?",
    "Nhân là gì trong tư tưởng Khổng Tử?",
    "Ngũ đức của Khổng Tử?",
    "Luận Ngữ nói về điều gì?",
  ];

  return (
    <>
      {/* Chat Toggle Button */}
      <motion.div
        className="fixed bottom-6 right-6 z-50"
        initial={{ scale: 0, rotate: 180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 2, duration: 0.6, type: "spring", stiffness: 200 }}
      >
        <Button
          onClick={() => setIsOpen(!isOpen)}
          size="lg"
          className="relative w-16 h-16 rounded-full bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90 shadow-2xl transition-all duration-300 hover:scale-110 group overflow-hidden"
        >
          {/* Animated Background */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>

          <AnimatePresence mode="wait">
            {isOpen ? (
              <motion.div
                key="close"
                initial={{ rotate: -90, opacity: 0, scale: 0.8 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 90, opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
                className="relative z-10"
              >
                <X className="w-7 h-7" />
              </motion.div>
            ) : (
              <motion.div
                key="open"
                initial={{ rotate: 90, opacity: 0, scale: 0.8 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: -90, opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
                className="relative z-10"
              >
                <MessageCircle className="w-7 h-7" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pulsing Ring */}
          <div className="absolute inset-0 rounded-full border-4 border-white/30 animate-pulse"></div>
        </Button>

        {/* Notification Badge */}
        {!isOpen && (
          <motion.div
            className="absolute -top-2 -right-2 w-7 h-7 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-lg"
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.2, 1] }}
            transition={{ delay: 3, duration: 0.4 }}
          >
            <motion.span
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              儒
            </motion.span>
          </motion.div>
        )}

        {/* Tooltip */}
        {!isOpen && (
          <motion.div
            className="absolute bottom-full right-0 mb-3 px-3 py-1 bg-gray-900 text-white text-sm rounded-lg whitespace-nowrap pointer-events-none"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 4, duration: 0.3 }}
          >
            Hỏi về Khổng Tử
            <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
          </motion.div>
        )}
      </motion.div>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed bottom-24 right-6 z-40 w-96 h-[40rem] max-w-[calc(100vw-3rem)] max-h-[calc(100vh-8rem)]"
            initial={{ opacity: 0, y: 100, scale: 0.8, rotateY: -15 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateY: 0 }}
            exit={{ opacity: 0, y: 100, scale: 0.8, rotateY: 15 }}
            transition={{ duration: 0.4, type: "spring", damping: 20 }}
          >
            <Card className="h-full flex flex-col shadow-2xl border-2 border-primary/20 bg-white/98 backdrop-blur-sm overflow-hidden">
              {/* Header */}
              <CardHeader className="px-4 py-4 bg-gradient-to-r from-primary via-blue-600 to-purple-600 text-white relative overflow-hidden">
                {/* Animated Background Pattern */}
                <div className="absolute inset-0 opacity-20">
                  {["智", "仁", "礼", "义", "信"].map((char, index) => (
                    <motion.div
                      key={index}
                      className="absolute text-3xl font-bold text-white/30 select-none pointer-events-none"
                      style={{
                        left: `${index * 18 + 5}%`,
                        top: "50%",
                        transform: "translateY(-50%)",
                      }}
                      animate={{
                        y: [-8, 8, -8],
                        opacity: [0.4, 0.2, 0.4],
                        rotate: [-2, 2, -2],
                      }}
                      transition={{
                        duration: 4 + index * 0.5,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    >
                      {char}
                    </motion.div>
                  ))}
                </div>

                <div className="flex items-center justify-between relative z-20 min-h-[60px]">
                  <div className="flex items-center space-x-3">
                    <motion.div
                      className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/30 shadow-lg"
                      whileHover={{ rotate: 360, scale: 1.1 }}
                      transition={{ duration: 0.6 }}
                    >
                      <Bot className="w-7 h-7" />
                    </motion.div>
                    <div className="flex flex-col justify-center">
                      <h3 className="font-bold text-lg leading-tight">
                        Trợ lý Chatbot
                      </h3>
                      <p className="text-sm opacity-90 leading-tight">
                        Giải đáp về Khổng Tử
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <Badge className="bg-green-500/25 text-green-100 border border-green-400/40 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm">
                      <motion.div
                        className="w-2.5 h-2.5 bg-green-400 rounded-full mr-2 shadow-sm"
                        animate={{ scale: [1, 1.3, 1], opacity: [0.8, 1, 0.8] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                      <span className="text-xs font-semibold">Online</span>
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              {/* Messages */}
              <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-amber-50/30 via-white/50 to-cyan-50/30">
                {messages.map((message, index) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className={`flex ${
                      message.type === "user" ? "justify-end" : "justify-start"
                    } group`}
                  >
                    <div
                      className={`max-w-[85%] ${
                        message.type === "user" ? "order-2" : "order-1"
                      }`}
                    >
                      <motion.div
                        className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                          message.type === "user"
                            ? "bg-gradient-to-r from-primary to-blue-600 text-white rounded-br-md shadow-lg"
                            : "bg-white border border-gray-200 rounded-bl-md shadow-md hover:shadow-lg transition-shadow"
                        }`}
                        whileHover={{ scale: 1.02 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div
                          className={`${
                            message.type === "bot"
                              ? "prose prose-sm max-w-none"
                              : ""
                          }`}
                        >
                          {formatMessageContent(message.content)}
                        </div>

                        {/* Manual TTS button for bot messages */}
                        {message.type === "bot" &&
                          message.content &&
                          !isLoading && (
                            <button
                              onClick={() => speakText(message.content)}
                              className="mt-2 text-xs text-blue-500 hover:text-blue-700 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity"
                              disabled={isPlayingAudio}
                            >
                              <Volume2 className="w-3 h-3" />
                              <span>
                                {isPlayingAudio ? "Đang phát..." : "Nghe lại"}
                              </span>
                            </button>
                          )}
                        {/* Streaming cursor effect cho bot messages đang được type */}
                        {message.type === "bot" &&
                          isLoading &&
                          message.content && (
                            <motion.span
                              className="inline-block w-2 h-4 bg-primary/70 ml-1"
                              animate={{ opacity: [1, 0, 1] }}
                              transition={{ duration: 1, repeat: Infinity }}
                            />
                          )}
                      </motion.div>
                      <div
                        className={`text-xs text-gray-500 mt-1 px-1 ${
                          message.type === "user" ? "text-right" : "text-left"
                        }`}
                      >
                        {formatTime(message.timestamp)}
                      </div>
                    </div>

                    <motion.div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shadow-md ${
                        message.type === "user"
                          ? "order-1 mr-3 bg-gradient-to-r from-primary to-blue-600 text-white"
                          : "order-2 ml-3 bg-gradient-to-r from-amber-400 to-orange-500 text-white"
                      }`}
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      transition={{ duration: 0.2 }}
                    >
                      {message.type === "user" ? (
                        <User className="w-4 h-4" />
                      ) : (
                        <span className="text-xs">儒</span>
                      )}
                    </motion.div>
                  </motion.div>
                ))}

                {/* Loading Message */}
                {isLoading &&
                  !messages.some(
                    (m) => m.type === "bot" && m.content === ""
                  ) && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex justify-start"
                    >
                      <div className="order-2 ml-3 w-8 h-8 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white flex items-center justify-center text-sm font-bold shadow-md">
                        儒
                      </div>
                      <div className="order-1 bg-white border border-gray-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-md">
                        <div className="flex items-center space-x-2">
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                          <span className="text-sm text-gray-600">
                            Đang suy nghĩ...
                          </span>
                          <div className="flex space-x-1">
                            {[0, 1, 2].map((i) => (
                              <motion.div
                                key={i}
                                className="w-1 h-1 bg-primary rounded-full"
                                animate={{ scale: [1, 1.5, 1] }}
                                transition={{
                                  duration: 0.8,
                                  repeat: Infinity,
                                  delay: i * 0.2,
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                {/* Suggested Questions */}
                {messages.length === 1 && !isLoading && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="space-y-2"
                  >
                    <p className="text-xs text-gray-500 text-center mb-3">
                      💡 Câu hỏi gợi ý:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {suggestedQuestions.map((question, index) => (
                        <motion.button
                          key={index}
                          className="text-xs px-3 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-full text-blue-700 hover:from-blue-100 hover:to-indigo-100 transition-all duration-200"
                          onClick={() => setInputMessage(question)}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {question}
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                )}

                <div ref={messagesEndRef} />
              </CardContent>

              {/* Input */}
              <div className="p-4 border-t bg-white/90 backdrop-blur-sm">
                <div className="flex space-x-2">
                  <div className="flex-1 relative">
                    <Input
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder={
                        isListening
                          ? "🎤 Đang nghe... hãy nói gì đó!"
                          : "Hỏi về Khổng Tử... hoặc nhấn mic để nói"
                      }
                      className={`w-full text-sm border-2 rounded-xl bg-white/80 backdrop-blur-sm transition-all duration-200 ${
                        isListening
                          ? "border-red-400 ring-2 ring-red-200 animate-pulse"
                          : "border-primary/20 focus:border-primary"
                      }`}
                      disabled={isLoading}
                    />

                    {/* Voice Transcript Overlay */}
                    {voiceTranscript && (
                      <div className="absolute top-full left-0 right-0 mt-1 p-2 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700 z-10">
                        <span className="text-xs text-blue-500">
                          🎤 Đang nghe:{" "}
                        </span>
                        {voiceTranscript}
                        <motion.span
                          className="inline-block w-1 h-4 bg-blue-500 ml-1"
                          animate={{ opacity: [1, 0, 1] }}
                          transition={{ duration: 0.8, repeat: Infinity }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Voice Input Button */}
                  {isVoiceSupported && (
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Button
                        onClick={toggleVoiceInput}
                        size="sm"
                        disabled={isLoading}
                        className={`px-4 rounded-xl transition-all duration-200 ${
                          isListening
                            ? "bg-red-500 hover:bg-red-600 animate-pulse"
                            : "bg-green-500 hover:bg-green-600"
                        }`}
                      >
                        {isListening ? (
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ duration: 0.5, repeat: Infinity }}
                          >
                            <MicOff className="w-4 h-4" />
                          </motion.div>
                        ) : (
                          <Mic className="w-4 h-4" />
                        )}
                      </Button>
                    </motion.div>
                  )}

                  {/* Speaker Button */}
                  {isVoiceSupported && (
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Button
                        onClick={toggleSpeaking}
                        size="sm"
                        disabled={isLoading}
                        className={`px-4 rounded-xl transition-all duration-200 ${
                          isSpeakingEnabled
                            ? "bg-blue-500 hover:bg-blue-600"
                            : "bg-gray-400 hover:bg-gray-500"
                        } ${isPlayingAudio ? "animate-pulse" : ""}`}
                      >
                        {isPlayingAudio ? (
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ duration: 0.3, repeat: Infinity }}
                          >
                            <Volume2 className="w-4 h-4" />
                          </motion.div>
                        ) : isSpeakingEnabled ? (
                          <Volume2 className="w-4 h-4" />
                        ) : (
                          <VolumeX className="w-4 h-4" />
                        )}
                      </Button>
                    </motion.div>
                  )}

                  <Button
                    onClick={() => sendMessage()}
                    size="sm"
                    disabled={!inputMessage.trim() || isLoading}
                    className="px-4 rounded-xl bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90 transition-all duration-200"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex flex-col space-y-1 mt-2">
                  <p className="text-xs text-gray-500 text-center">
                    🤖 AI có thể mắc lỗi. Hãy kiểm chứng thông tin quan trọng về
                    Khổng Tử.
                  </p>

                  {/* Error Messages */}
                  {permissionError && (
                    <motion.p
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-red-600 text-center bg-red-50 border border-red-200 rounded-lg px-2 py-1"
                    >
                      {permissionError}
                    </motion.p>
                  )}

                  {/* Voice Status */}
                  {isVoiceSupported && !permissionError && (
                    <div className="text-xs text-center space-y-1">
                      <p
                        className={`${
                          isListening
                            ? "text-red-600 font-semibold animate-pulse"
                            : "text-blue-600"
                        }`}
                      >
                        {isListening
                          ? "🔴 Đang nghe... Hãy nói rõ ràng!"
                          : "🎤 Nhấn mic để nói trực tiếp - AI sẽ trả lời bằng giọng nói"}
                      </p>
                      <p
                        className={`${
                          isSpeakingEnabled ? "text-blue-600" : "text-gray-500"
                        }`}
                      >
                        {isPlayingAudio
                          ? "🔊 Đang phát âm thanh..."
                          : isSpeakingEnabled
                          ? "🔊 Chế độ giọng nói: BẬT - Chỉ phản hồi khi dùng mic"
                          : "🔇 Chế độ giọng nói: TẮT - Gõ text sẽ chỉ hiển thị"}
                      </p>
                    </div>
                  )}

                  {!isVoiceSupported && !permissionError && (
                    <p className="text-xs text-orange-500 text-center">
                      ⚠️ Trình duyệt chưa hỗ trợ voice input
                    </p>
                  )}
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
