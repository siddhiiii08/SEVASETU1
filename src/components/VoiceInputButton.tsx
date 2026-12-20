import React, { useState, useRef, useEffect } from "react";
import { Mic, Square, Upload, Loader2 } from "lucide-react";
import { transcribeVoiceAudio } from "../services/api";

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  language?: "en" | "kn" | "hi";
  showLanguagePicker?: boolean;
  onLanguageChange?: (lang: "en" | "kn" | "hi") => void;
  label?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [0]: { transcript: string };
    };
  };
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function supportsMediaRecorder(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
  );
}

function pickAudioMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      if (commaIdx === -1) {
        reject(new Error("Failed to read recorded audio."));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error("Failed to read audio file."));
    reader.readAsDataURL(blob);
  });
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({
  onTranscript,
  language = "en",
  showLanguagePicker = false,
  onLanguageChange,
  label = "Speak Your Request (Voice Input)",
}) => {
  const [localLang, setLocalLang] = useState<"en" | "kn" | "hi">(language);
  const [listening, setListening] = useState(false);
  const [captureMode, setCaptureMode] = useState<"speech" | "recorder" | null>(null);
  const [transcribing, setTranscribing] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const speechFailedRef = useRef(false);
  const unmountedRef = useRef(false);
  const onTranscriptRef = useRef(onTranscript);
  const activeLang = onLanguageChange ? language : localLang;
  const activeLangRef = useRef(activeLang);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    activeLangRef.current = activeLang;
  }, [activeLang]);

  useEffect(() => {
    setLocalLang(language);
  }, [language]);

  useEffect(() => {
    if (!listening || captureMode !== "recorder") {
      setElapsedSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [listening, captureMode]);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup stop errors
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore cleanup stop errors
        }
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    };
  }, []);

  const handleLangSwitch = (next: "en" | "kn" | "hi") => {
    setLocalLang(next);
    onLanguageChange?.(next);
  };

  const transcribeBlob = async (blob: Blob, fallbackMime: string) => {
    if (blob.size === 0) {
      setErrorMsg("No audio was captured. Please tap the button and speak clearly.");
      return;
    }
    if (blob.size > 5 * 1024 * 1024) {
      setErrorMsg("Audio recording is too large (max 5 MB). Please keep recordings under 2 minutes.");
      return;
    }

    setTranscribing(true);
    setErrorMsg("");
    try {
      const audioBase64 = await blobToBase64(blob);
      const mimeType = (blob.type || fallbackMime || "audio/webm").split(";")[0].trim();
      const res = await transcribeVoiceAudio({
        audioBase64,
        mimeType,
        language: activeLangRef.current,
      });
      if (!unmountedRef.current && res?.transcript) {
        onTranscriptRef.current(res.transcript);
      }
    } catch (err) {
      if (!unmountedRef.current) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Could not transcribe audio. Please try again or type your request."
        );
      }
    } finally {
      if (!unmountedRef.current) {
        setTranscribing(false);
      }
    }
  };

  const startMediaRecorder = async () => {
    if (!supportsMediaRecorder()) {
      setErrorMsg(
        "Live microphone recording is unavailable in this browser. Use Upload Audio or type directly in the box."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (unmountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      mediaStreamRef.current = stream;
      chunksRef.current = [];

      const mimeType = pickAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        if (!unmountedRef.current) {
          setListening(false);
          setCaptureMode(null);
          setErrorMsg("Microphone recording stopped unexpectedly. Please try again.");
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        const recordedMime = recorder.mimeType || mimeType || "audio/webm";
        const recordedBlob = new Blob(chunksRef.current, { type: recordedMime });
        chunksRef.current = [];
        if (!unmountedRef.current) {
          setListening(false);
          setCaptureMode(null);
          void transcribeBlob(recordedBlob, recordedMime);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setListening(true);
      setCaptureMode("recorder");
      setErrorMsg("");
    } catch (err) {
      const errName = err instanceof DOMException ? err.name : "";
      if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
        setErrorMsg(
          "Microphone permission was denied. Allow mic access in your browser, or use Upload Audio."
        );
      } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
        setErrorMsg("No microphone was detected on this device. You can upload an audio clip instead.");
      } else {
        setErrorMsg("Unable to access microphone here. You can upload an audio clip or type below.");
      }
    }
  };

  const stopActiveCapture = () => {
    if (captureMode === "speech" && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      setListening(false);
      setCaptureMode(null);
      setInterimText("");
      return;
    }

    if (captureMode === "recorder" && mediaRecorderRef.current) {
      if (mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      } else {
        setListening(false);
        setCaptureMode(null);
      }
    }
  };

  const toggleListening = () => {
    if (transcribing) return;
    setErrorMsg("");

    if (listening) {
      stopActiveCapture();
      return;
    }

    const SpeechRec = !speechFailedRef.current ? getSpeechRecognitionCtor() : null;
    if (!SpeechRec) {
      void startMediaRecorder();
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang =
        activeLang === "kn" ? "kn-IN" : activeLang === "hi" ? "hi-IN" : "en-IN";
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let finalTranscript = "";
        let liveInterim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const chunk = event.results[i][0]?.transcript || "";
          if (event.results[i].isFinal) {
            finalTranscript += chunk + " ";
          } else {
            liveInterim += chunk + " ";
          }
        }
        setInterimText(liveInterim.trim());
        if (finalTranscript.trim()) {
          onTranscriptRef.current(finalTranscript.trim());
          setInterimText("");
        }
      };

      recognition.onerror = (event: { error: string }) => {
        recognitionRef.current = null;
        setListening(false);
        setCaptureMode(null);
        setInterimText("");

        const recoverableWithRecorder =
          event.error === "network" ||
          event.error === "service-not-allowed" ||
          event.error === "language-not-supported" ||
          event.error === "audio-capture";

        if (recoverableWithRecorder && supportsMediaRecorder()) {
          speechFailedRef.current = true;
          void startMediaRecorder();
          return;
        }

        if (event.error === "not-allowed") {
          setErrorMsg(
            "Microphone permission was denied. Allow mic access in your browser, or use Upload Audio."
          );
        } else if (event.error !== "aborted" && event.error !== "no-speech") {
          setErrorMsg(
            "Voice recognition paused. Tap Speak again, use Upload Audio, or type directly."
          );
        }
      };

      recognition.onend = () => {
        setListening(false);
        setCaptureMode(null);
        setInterimText("");
      };

      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
      setCaptureMode("speech");
    } catch {
      setListening(false);
      setCaptureMode(null);
      if (supportsMediaRecorder()) {
        speechFailedRef.current = true;
        void startMediaRecorder();
      } else {
        setErrorMsg("Unable to start live voice input here. Try Upload Audio or type below.");
      }
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("audio/")) {
      setErrorMsg("Please choose an audio file (MP3, WAV, M4A, OGG, or WebM).");
      return;
    }

    await transcribeBlob(file, file.type);
  };

  return (
    <div className="space-y-3">
      {showLanguagePicker && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#52606D]">Voice language:</span>
          {[
            { code: "en" as const, name: "English" },
            { code: "kn" as const, name: "ಕನ್ನಡ (Kannada)" },
            { code: "hi" as const, name: "हिन्दी (Hindi)" },
          ].map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => handleLangSwitch(opt.code)}
              aria-pressed={activeLang === opt.code}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors min-h-[36px] ${
                activeLang === opt.code
                  ? "bg-[#2D5A4A] text-white border-[#2D5A4A]"
                  : "bg-white text-[#1F2A33] border-[#D8D0BC] hover:bg-[#FBF7F0]"
              }`}
            >
              {opt.name}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={toggleListening}
          disabled={transcribing}
          aria-pressed={listening}
          className={`w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-4 rounded-xl text-base font-semibold transition-all duration-150 min-h-[52px] border-2 disabled:opacity-65 ${
            listening
              ? "bg-[#B5483A] border-[#B5483A] text-white shadow-md"
              : "bg-[#FDF3E4] border-[#D98324] text-[#7A440B] hover:bg-[#FBE6C5]"
          }`}
        >
          {transcribing ? (
            <>
              <Loader2 className="w-5 h-5 shrink-0 animate-spin" aria-hidden="true" />
              <span>Transcribing speech...</span>
            </>
          ) : listening ? (
            <>
              <span className="relative flex h-3.5 w-3.5 shrink-0" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-white" />
              </span>
              <Square className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                {captureMode === "recorder"
                  ? `Recording (${activeLang.toUpperCase()}) ${formatTimer(elapsedSeconds)}... Tap to Stop`
                  : `Listening (${activeLang.toUpperCase()})... Tap to Stop`}
              </span>
            </>
          ) : (
            <>
              <Mic className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </>
          )}
        </button>

        <label
          className={`inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl border border-[#D8D0BC] bg-white text-sm font-semibold text-[#1F2A33] min-h-[52px] transition-colors ${
            listening || transcribing
              ? "opacity-50 pointer-events-none"
              : "cursor-pointer hover:bg-[#FBF7F0] hover:border-[#2D5A4A]/50"
          }`}
        >
          <Upload className="w-4 h-4 text-[#2D5A4A] shrink-0" aria-hidden="true" />
          <span>Upload Audio</span>
          <input
            type="file"
            accept="audio/*"
            disabled={listening || transcribing}
            onChange={handleAudioUpload}
            className="sr-only"
          />
        </label>
      </div>

      {listening && (
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-[#B5483A]">
            {captureMode === "recorder"
              ? "Recording your voice. Tap Stop when finished and your speech will appear in the text box."
              : "Speak clearly into your microphone. Your words will appear in the text box below so you can review and edit them."}
          </p>
          {interimText && (
            <p className="text-sm text-[#1F2A33] bg-[#FBF7F0] px-3 py-2 rounded-lg border border-[#E5DEC9] italic">
              Hearing: &ldquo;{interimText}&rdquo;
            </p>
          )}
        </div>
      )}

      {errorMsg && (
        <p className="text-sm text-[#8E2F23] bg-[#FCECE9] px-3 py-2 rounded-lg border border-[#B5483A]/30">
          {errorMsg}
        </p>
      )}
    </div>
  );
};
