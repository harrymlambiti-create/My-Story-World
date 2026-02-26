import { GoogleGenAI, Type, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export interface CharacterTraits {
  name: string;
  age: number;
  gender: string;
  skinTone: string;
  hairStyle: string;
  outfit: string;
  personality: string[];
  referenceImage?: string; // base64
}

export interface StoryPage {
  pageNumber: number;
  text: string;
  illustrationPrompt: string;
  choices?: { text: string }[];
}

export interface GeneratedStory {
  title: string;
  pages: StoryPage[];
}

export const geminiService = {
  // ... (generateCharacterPortrait remains same)
  async generateCharacterPortrait(traits: CharacterTraits): Promise<string> {
    const prompt = `A high-quality 3D Pixar-style character portrait of a child. 
    Details: Name: ${traits.name}, Age: ${traits.age}, Gender: ${traits.gender}, 
    Skin Tone: ${traits.skinTone}, Hair Style: ${traits.hairStyle}, 
    Outfit: ${traits.outfit}. Personality: ${traits.personality.join(", ")}. 
    The background should be a soft, simple studio color. Vibrant, friendly, and professional children's book quality.
    ${traits.referenceImage ? "Use the provided reference image for the character's facial features and overall look." : ""}`;

    const parts: any[] = [{ text: prompt }];
    if (traits.referenceImage) {
      parts.push({
        inlineData: {
          mimeType: "image/png",
          data: traits.referenceImage.split(',')[1] || traits.referenceImage
        }
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [{ parts }],
      config: {
        imageConfig: { aspectRatio: "1:1" }
      }
    });

    const imagePart = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
    if (!imagePart?.inlineData) throw new Error("Failed to generate character portrait");
    
    return `data:image/png;base64,${imagePart.inlineData.data}`;
  },

  async generateStory(character: CharacterTraits, theme: string, ageGroup: string, length: number, artStylePrompt: string, moral?: string, isInteractive: boolean = false): Promise<GeneratedStory> {
    const prompt = `Create a children's story for age group ${ageGroup}.
    Hero: ${character.name}, a ${character.age}-year-old ${character.gender} with ${character.hairStyle} hair, wearing ${character.outfit}.
    Theme: ${theme}.
    Art Style: ${artStylePrompt}.
    Length: ${length} pages.
    ${moral ? `Moral Lesson: ${moral}.` : ""}
    ${isInteractive ? "This is an interactive story. Each page (except the last one) should end with 2 distinct choices for the reader to make." : ""}
    
    Return a JSON object with:
    - title: A catchy title.
    - pages: An array of ${length} objects, each with 'pageNumber', 'text' (2-4 sentences suitable for kids), and 'illustrationPrompt' (a detailed artistic description for an AI image generator, maintaining character consistency and the specified art style).
    ${isInteractive ? "Each page object should also include a 'choices' array of 2 objects with a 'text' property." : ""}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            pages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  pageNumber: { type: Type.INTEGER },
                  text: { type: Type.STRING },
                  illustrationPrompt: { type: Type.STRING },
                  choices: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        text: { type: Type.STRING }
                      },
                      required: ["text"]
                    }
                  }
                },
                required: ["pageNumber", "text", "illustrationPrompt"]
              }
            }
          },
          required: ["title", "pages"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  },

  async generateNextPage(
    character: CharacterTraits, 
    storyContext: { title: string, previousPages: { text_content: string }[] }, 
    choiceMade: string,
    isLastPage: boolean,
    artStylePrompt: string
  ): Promise<StoryPage> {
    const prompt = `Continue the children's story titled "${storyContext.title}".
    Hero: ${character.name}, a ${character.age}-year-old ${character.gender} with ${character.hairStyle} hair, wearing ${character.outfit}.
    Art Style: ${artStylePrompt}.
    
    Story so far:
    ${storyContext.previousPages.map((p, i) => `Page ${i+1}: ${p.text_content}`).join('\n')}
    
    The reader chose: "${choiceMade}"
    
    Generate the next page (Page ${storyContext.previousPages.length + 1}).
    ${isLastPage ? "This is the final page, so bring the story to a happy conclusion." : "This page should end with 2 distinct choices for the reader to make."}
    
    Return a JSON object with:
    - pageNumber: ${storyContext.previousPages.length + 1}
    - text: 2-4 sentences suitable for kids.
    - illustrationPrompt: a detailed artistic description for an AI image generator, maintaining the specified art style.
    ${isLastPage ? "" : "- choices: an array of 2 objects with a 'text' property."}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pageNumber: { type: Type.INTEGER },
            text: { type: Type.STRING },
            illustrationPrompt: { type: Type.STRING },
            choices: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING }
                },
                required: ["text"]
              }
            }
          },
          required: ["pageNumber", "text", "illustrationPrompt"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  },

  async generateIllustration(prompt: string, character: CharacterTraits, artStylePrompt: string): Promise<string> {
    const fullPrompt = `${artStylePrompt}. 
    Scene: ${prompt}. 
    The main character must look like: ${character.name}, ${character.age} years old, ${character.gender}, ${character.skinTone} skin, ${character.hairStyle} hair, wearing ${character.outfit}. 
    ${character.referenceImage ? "Use the provided reference image to maintain character consistency for the hero." : ""}
    Maintain consistent art style throughout the book. High detail, magical atmosphere.`;

    const parts: any[] = [{ text: fullPrompt }];
    if (character.referenceImage) {
      parts.push({
        inlineData: {
          mimeType: "image/png",
          data: character.referenceImage.split(',')[1] || character.referenceImage
        }
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [{ parts }],
      config: {
        imageConfig: { aspectRatio: "16:9" }
      }
    });

    const imagePart = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
    if (!imagePart?.inlineData) throw new Error("Failed to generate illustration");
    
    return `data:image/png;base64,${imagePart.inlineData.data}`;
  },

  async generateSpeech(text: string, voiceName: string = 'Kore', language: string = 'English', voiceSample?: string): Promise<string> {
    try {
      const isPrebuilt = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'].includes(voiceName);
      
      let response;
      if (isPrebuilt) {
        response = await ai.models.generateContent({
          model: "gemini-2.5-flash-preview-tts",
          contents: [{ parts: [{ text: `Read this story page warmly and clearly for a child in ${language}: ${text}` }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voiceName as any }
              }
            }
          }
        });
      } else if (voiceSample) {
        // Cloned voice approach using native audio model
        response = await ai.models.generateContent({
          model: "gemini-2.5-flash-native-audio-preview-09-2025",
          contents: [
            {
              parts: [
                {
                  inlineData: {
                    mimeType: "audio/webm", // Or whatever the sample is
                    data: voiceSample.split(',')[1] || voiceSample
                  }
                },
                {
                  text: `Listen to this voice sample. Now, in exactly this same voice and tone, read the following text for a children's story in ${language}: ${text}. Output ONLY the audio of you reading the text.`
                }
              ]
            }
          ],
          config: {
            responseModalities: [Modality.AUDIO]
          }
        });
      } else {
        // Fallback to default prebuilt
        return this.generateSpeech(text, 'Kore', language);
      }

      const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
      if (!part?.inlineData?.data) throw new Error("No audio data found in response");

      const base64Audio = part.inlineData.data;
      const mimeType = part.inlineData.mimeType;
      console.log("Gemini audio response:", { mimeType, dataLength: base64Audio.length });

      if (base64Audio.startsWith('data:')) {
        console.log("Response already contains a data URL");
        return base64Audio;
      }
      if (mimeType && mimeType !== 'audio/pcm' && mimeType !== 'application/octet-stream') {
        console.log("Using model-provided container format:", mimeType);
        return `data:${mimeType};base64,${base64Audio}`;
      }

      // Otherwise, assume raw PCM (16-bit, 24kHz, mono) and wrap in WAV
      const cleanBase64 = base64Audio.replace(/[^A-Za-z0-9+/=]/g, '');
      let bytes: Uint8Array;
      let len = 0;
      try {
        const binaryString = atob(cleanBase64);
        console.log("Decoded binary length:", binaryString.length, "First 4 bytes:", binaryString.substring(0, 4));
        
        // Check if it's already a WAV file (starts with RIFF)
        if (binaryString.length > 4 && binaryString.substring(0, 4) === 'RIFF') {
          console.log("Audio data is already a WAV file, skipping wrapping.");
          return `data:audio/wav;base64,${cleanBase64}`;
        }

        len = binaryString.length;
        // 16-bit PCM must have an even number of bytes
        if (len % 2 !== 0) len--; 
        bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
      } catch (e) {
        console.error("Base64 decoding failed:", e);
        throw new Error("Failed to decode audio data");
      }

      // WAV Header (44 bytes)
      const wavHeader = new ArrayBuffer(44);
      const view = new DataView(wavHeader);

      const writeString = (view: DataView, offset: number, str: string) => {
        for (let i = 0; i < str.length; i++) {
          view.setUint8(offset + i, str.charCodeAt(i));
        }
      };

      // RIFF chunk descriptor
      writeString(view, 0, 'RIFF');
      view.setUint32(4, 36 + len, true);
      writeString(view, 8, 'WAVE');

      // "fmt " sub-chunk
      writeString(view, 12, 'fmt ');
      view.setUint32(16, 16, true);          // Subchunk1Size (16 for PCM)
      view.setUint16(20, 1, true);           // AudioFormat (1 for PCM)
      view.setUint16(22, 1, true);           // NumChannels (1 for Mono)
      view.setUint32(24, 24000, true);       // SampleRate (24000Hz)
      view.setUint32(28, 48000, true);       // ByteRate (SampleRate * NumChannels * BitsPerSample/8)
      view.setUint16(32, 2, true);           // BlockAlign (NumChannels * BitsPerSample/8)
      view.setUint16(34, 16, true);          // BitsPerSample (16 bits)

      // "data" sub-chunk
      writeString(view, 36, 'data');
      view.setUint32(40, len, true);         // Subchunk2Size

      const wavBlob = new Blob([wavHeader, bytes], { type: 'audio/wav' });
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            resolve(reader.result);
          } else {
            reject(new Error("Failed to convert audio to data URL"));
          }
        };
        reader.onerror = reject;
        reader.readAsDataURL(wavBlob);
      });
    } catch (error) {
      console.error("generateSpeech error:", error);
      throw error;
    }
  }
};
