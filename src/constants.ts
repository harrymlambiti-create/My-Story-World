import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const THEMES = [
  { id: 'fantasy', name: 'Magic Fantasy', icon: '✨' },
  { id: 'jungle', name: 'Wild Jungle', icon: '🌿' },
  { id: 'space', name: 'Outer Space', icon: '🚀' },
  { id: 'ocean', name: 'Deep Ocean', icon: '🌊' },
  { id: 'school', name: 'School Adventure', icon: '🎒' },
  { id: 'dinosaur', name: 'Dino World', icon: '🦖' },
  { id: 'superhero', name: 'Superheroes', icon: '🦸' },
  { id: 'underwater', name: 'Underwater', icon: '🧜' },
  { id: 'farm', name: 'Farm Life', icon: '🚜' },
  { id: 'winter', name: 'Winter Wonder', icon: '❄️' },
];

export const AGE_GROUPS = [
  { id: '3-5', name: 'Toddlers (3-5)' },
  { id: '6-8', name: 'Early Readers (6-8)' },
  { id: '9-12', name: 'Big Kids (9-12)' },
];

export const VOICES = [
  { id: 'Kore', name: 'Kore (Warm & Kind)', description: 'Perfect for bedtime stories' },
  { id: 'Puck', name: 'Puck (Playful & Energetic)', description: 'Great for adventures' },
  { id: 'Charon', name: 'Charon (Deep & Wise)', description: 'Ideal for fables and myths' },
  { id: 'Fenrir', name: 'Fenrir (Strong & Bold)', description: 'Best for action stories' },
  { id: 'Zephyr', name: 'Zephyr (Soft & Calm)', description: 'Soothing and gentle' },
];

export const TEMPLATES = [
  { 
    id: 'fairy-tale', 
    name: 'Classic Fairy Tale', 
    description: 'Once upon a time in a far away kingdom...',
    theme: 'fantasy',
    moral: 'Kindness always wins.'
  },
  { 
    id: 'space-odyssey', 
    name: 'Space Odyssey', 
    description: 'A journey beyond the stars to discover new worlds.',
    theme: 'space',
    moral: 'Curiosity leads to great discoveries.'
  },
  { 
    id: 'jungle-quest', 
    name: 'Jungle Quest', 
    description: 'Deep in the heart of the wild jungle, a secret awaits.',
    theme: 'jungle',
    moral: 'Bravery is found in the heart.'
  },
  { 
    id: 'dino-discovery', 
    name: 'Dino Discovery', 
    description: 'Travel back in time to meet the giants of the past.',
    theme: 'dinosaur',
    moral: 'Friendship transcends time.'
  }
];

export const LANGUAGES = [
  { id: 'English', name: 'English' },
  { id: 'Spanish', name: 'Spanish' },
  { id: 'French', name: 'French' },
  { id: 'German', name: 'German' },
  { id: 'Italian', name: 'Italian' },
  { id: 'Japanese', name: 'Japanese' },
  { id: 'Korean', name: 'Korean' },
  { id: 'Chinese', name: 'Chinese' },
  { id: 'Portuguese', name: 'Portuguese' },
];

export const ART_STYLES = [
  { id: 'pixar', name: 'Pixar 3D', description: 'Vibrant, 3D animated style', prompt: 'Pixar 3D style, high-quality 3D render, vibrant colors, soft lighting' },
  { id: 'watercolor', name: 'Watercolor', description: 'Soft, artistic hand-painted look', prompt: 'soft watercolor painting, hand-drawn, artistic, delicate textures, pastel colors' },
  { id: 'comic', name: 'Comic Book', description: 'Bold lines and dynamic action', prompt: 'modern comic book style, bold outlines, vibrant colors, dynamic shading' },
  { id: 'storybook', name: 'Classic Storybook', description: 'Traditional children\'s book feel', prompt: 'classic children\'s storybook illustration, detailed, warm, nostalgic' },
  { id: 'anime', name: 'Studio Ghibli', description: 'Whimsical and hand-drawn anime', prompt: 'Studio Ghibli anime style, whimsical, detailed hand-drawn backgrounds, soft atmosphere' },
];

export interface Character {
  id: string;
  name: string;
  age: number;
  gender: string;
  skin_tone: string;
  hair_style: string;
  outfit_description: string;
  personality_traits: string; // JSON string
  portrait_url: string;
  reference_image_url?: string;
}

export interface Story {
  id: string;
  title: string;
  theme: string;
  hero_character_id: string;
  age_group: string;
  voice: string;
  language: string;
  art_style: string;
  total_pages: number;
  status: 'draft' | 'published';
  is_interactive: boolean;
  template_id?: string;
  created_at: string;
  character_name?: string;
}

export interface StoryChoice {
  text: string;
  target_page_id?: string; // If null, we generate it on the fly
}

export interface StoryPage {
  id: string;
  story_id: string;
  page_number: number;
  text_content: string;
  illustration_url: string;
  audio_url: string;
  choices?: string; // JSON string of StoryChoice[]
}

export interface FullStory extends Story {
  pages: StoryPage[];
  character: Character;
}

export interface VoiceProfile {
  id: string;
  user_id: string;
  name: string;
  sample_url: string;
  created_at: string;
}
