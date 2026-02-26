import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { Mic, MicOff, X, Sparkles, Volume2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const SAMPLE_RATE = 16000;

export const VoiceAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const audioQueueRef = useRef<Int16Array[]>([]);
  const isPlayingRef = useRef(false);

  const systemInstruction = `You are Sparky, the magical AI StoryWorld guide. 
Your goal is to help users understand how to use this website.
Key features of AI StoryWorld:
1. Create a Hero: Users can define a character's name, age, appearance, and personality. We use AI to generate a 3D Pixar-style portrait.
2. Generate Stories: Users choose a hero, a theme (like Space, Jungle, or Magic Forest), an age group, and a story length.
3. Interactive Reading: Stories are fully illustrated and narrated with high-quality AI voices.
4. Library: Users can revisit all their previous adventures.

Be warm, friendly, and helpful. Keep your answers concise and magical. 
If a user asks how to start, tell them to click "Create Hero" or "New Story".`;

  const stopAssistant = () => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    setIsActive(false);
    setIsConnecting(false);
    setIsSpeaking(false);
  };

  const startAssistant = async () => {
    setIsConnecting(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioContextRef.current = new AudioContext({ sampleRate: SAMPLE_RATE });
      sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
      processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);

      const sessionPromise = ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-09-2025",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction,
        },
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setIsConnecting(false);
            console.log("Live session opened");
            // Send a greeting
            sessionRef.current.send({ text: "Hi Sparky! Introduce yourself briefly." });
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.modelTurn?.parts) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.inlineData?.data) {
                  const base64Data = part.inlineData.data;
                  const binaryString = atob(base64Data);
                  const bytes = new Int16Array(binaryString.length / 2);
                  for (let i = 0; i < bytes.length; i++) {
                    bytes[i] = (binaryString.charCodeAt(i * 2) & 0xFF) | (binaryString.charCodeAt(i * 2 + 1) << 8);
                  }
                  audioQueueRef.current.push(bytes);
                  if (!isPlayingRef.current) {
                    playNextInQueue();
                  }
                }
              }
            }
            if (message.serverContent?.interrupted) {
              audioQueueRef.current = [];
              setIsSpeaking(false);
            }
          },
          onclose: () => {
            stopAssistant();
          },
          onerror: (err) => {
            console.error("Live error:", err);
            stopAssistant();
          }
        }
      });

      sessionRef.current = await sessionPromise;

      processorRef.current.onaudioprocess = (e) => {
        if (!sessionRef.current) return;
        
        const inputData = e.inputBuffer.getChannelData(0);
        const pcmData = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          pcmData[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7FFF;
        }
        
        const base64Data = btoa(String.fromCharCode(...new Uint8Array(pcmData.buffer)));
        sessionRef.current.sendRealtimeInput({
          media: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
        });
      };

      sourceRef.current.connect(processorRef.current);
      processorRef.current.connect(audioContextRef.current.destination);

    } catch (err) {
      console.error("Failed to start assistant:", err);
      setIsConnecting(false);
    }
  };

  const playNextInQueue = async () => {
    if (audioQueueRef.current.length === 0) {
      isPlayingRef.current = false;
      setIsSpeaking(false);
      return;
    }

    isPlayingRef.current = true;
    setIsSpeaking(true);
    const pcmData = audioQueueRef.current.shift()!;
    
    if (!audioContextRef.current) return;

    const audioBuffer = audioContextRef.current.createBuffer(1, pcmData.length, SAMPLE_RATE);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < pcmData.length; i++) {
      channelData[i] = pcmData[i] / 0x7FFF;
    }

    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContextRef.current.destination);
    source.onended = () => playNextInQueue();
    source.start();
  };

  const toggleAssistant = () => {
    if (isActive) {
      stopAssistant();
    } else {
      startAssistant();
    }
  };

  return (
    <>
      <div className="fixed bottom-8 right-8 z-[100]">
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              className="mb-4 w-80 glass p-6 rounded-[2rem] border border-accent/20 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-accent/10 rounded-2xl flex items-center justify-center border border-accent/20">
                    <Sparkles className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-white">Sparky</h3>
                    <p className="text-[10px] text-accent font-black uppercase tracking-widest">AI Guide</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-white/5 rounded-full transition-colors"
                >
                  <X className="w-4 h-4 text-white/40" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5 min-h-[100px] flex items-center justify-center text-center">
                  {isActive ? (
                    <div className="space-y-3">
                      <div className="flex justify-center gap-1 h-4 items-center">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <motion.div
                            key={i}
                            animate={{ 
                              height: isSpeaking ? [4, 16, 4] : 4,
                              opacity: isSpeaking ? 1 : 0.3
                            }}
                            transition={{ 
                              repeat: Infinity, 
                              duration: 0.5, 
                              delay: i * 0.1 
                            }}
                            className="w-1 bg-accent rounded-full"
                          />
                        ))}
                      </div>
                      <p className="text-sm text-white/60 font-medium">
                        {isSpeaking ? "Sparky is talking..." : "Sparky is listening..."}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-white/40 italic">
                      "Hi! I'm Sparky. Click the mic to start our magical chat!"
                    </p>
                  )}
                </div>

                <button
                  onClick={toggleAssistant}
                  disabled={isConnecting}
                  className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-bold transition-all ${
                    isActive 
                      ? "bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20" 
                      : "bg-accent text-black hover:bg-accent/90"
                  }`}
                >
                  {isConnecting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : isActive ? (
                    <>
                      <MicOff className="w-5 h-5" />
                      Stop Assistant
                    </>
                  ) : (
                    <>
                      <Mic className="w-5 h-5" />
                      Start Chatting
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(!isOpen)}
          className={`w-16 h-16 rounded-[2rem] flex items-center justify-center shadow-2xl border transition-all ${
            isOpen 
              ? "bg-white/10 border-white/20 text-white" 
              : "bg-accent border-accent/20 text-black"
          }`}
        >
          {isOpen ? <X className="w-6 h-6" /> : <Sparkles className="w-8 h-8" />}
          
          {!isOpen && isActive && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-[#050505] animate-pulse" />
          )}
        </motion.button>
      </div>
    </>
  );
};
