import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  RotateCcw,
  RotateCw,
  Settings,
  Plus, 
  BookOpen, 
  User as UserIcon, 
  Library, 
  ChevronRight, 
  ChevronLeft, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Play, 
  Pause,
  Trash2,
  Share2,
  Search,
  Pencil,
  Loader2,
  ArrowLeft,
  Check,
  ShieldCheck,
  Zap,
  Wand2,
  Upload,
  Mic
} from 'lucide-react';
import { geminiService, CharacterTraits } from './services/geminiService';
import { THEMES, AGE_GROUPS, VOICES, LANGUAGES, ART_STYLES, TEMPLATES, Character, Story, StoryPage, FullStory, VoiceProfile, cn } from './constants';
import { VoiceAssistant } from './components/VoiceAssistant';

// --- Components ---

const Button = ({ 
  children, 
  className, 
  variant = 'primary', 
  isLoading, 
  ...props 
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger', isLoading?: boolean }) => {
  const variants = {
    primary: 'bg-accent text-black hover:bg-accent/90 shadow-[0_0_20px_rgba(204,255,0,0.3)]',
    secondary: 'bg-white text-black hover:bg-white/90 shadow-md',
    outline: 'border border-white/20 text-white hover:bg-white/10 backdrop-blur-sm',
    ghost: 'text-white/60 hover:text-white hover:bg-white/5',
    danger: 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20'
  };

  return (
    <button 
      className={cn(
        "px-6 py-3 rounded-full font-display font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95",
        variants[variant],
        className
      )}
      disabled={isLoading}
      {...props}
    >
      {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : children}
    </button>
  );
};

const Card = ({ children, className, onClick }: { children: React.ReactNode, className?: string, onClick?: () => void }) => (
  <div 
    className={cn("glass rounded-[2rem] overflow-hidden", className)}
    onClick={onClick}
  >
    {children}
  </div>
);

// --- Views ---

const CharacterBuilder = ({ onComplete, onCancel }: { onComplete: () => void, onCancel: () => void }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [traits, setTraits] = useState<CharacterTraits>({
    name: '',
    age: 5,
    gender: 'boy',
    skinTone: 'fair',
    hairStyle: 'short curly brown',
    outfit: 'a red superhero cape and blue t-shirt',
    personality: ['brave', 'kind']
  });
  const [portrait, setPortrait] = useState<string | null>(null);
  const [referenceImage, setReferenceImage] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setReferenceImage(base64);
        setTraits(prev => ({ ...prev, referenceImage: base64 }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setPortrait(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const generatePreview = async () => {
    setLoading(true);
    try {
      const url = await geminiService.generateCharacterPortrait(traits);
      setPortrait(url);
    } catch (error) {
      console.error(error);
      alert("Failed to generate character portrait.");
    } finally {
      setLoading(false);
    }
  };

  const saveCharacter = async () => {
    if (!portrait) return;
    setLoading(true);
    try {
      const id = crypto.randomUUID();
      await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ...traits, 
          id, 
          portrait_url: portrait, 
          reference_image_url: referenceImage,
          skin_tone: traits.skinTone, 
          hair_style: traits.hairStyle, 
          outfit_description: traits.outfit, 
          personality_traits: traits.personality 
        })
      });
      onComplete();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={onCancel} className="p-2 hover:bg-stone-100 rounded-full transition-colors">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-3xl font-display font-bold">Create a Hero</h1>
      </div>

      <Card className="p-8 glass">
        <div className="flex gap-2 mb-8">
          {[1, 2, 3].map(s => (
            <div key={s} className={cn("h-1.5 flex-1 rounded-full transition-colors", s <= step ? "bg-accent" : "bg-white/10")} />
          ))}
        </div>

        {step === 1 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h2 className="text-2xl font-display font-bold mb-6 text-gradient">Basic Info</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-white/40 mb-2 uppercase tracking-widest">What's their name?</label>
                <input 
                  type="text" 
                  value={traits.name} 
                  onChange={e => setTraits({ ...traits, name: e.target.value })}
                  placeholder="e.g. Leo, Mia..."
                  className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-accent outline-none transition-all text-white placeholder:text-white/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/40 mb-2 uppercase tracking-widest">How old are they? ({traits.age})</label>
                <input 
                  type="range" min="3" max="12" 
                  value={traits.age} 
                  onChange={e => setTraits({ ...traits, age: parseInt(e.target.value) })}
                  className="w-full accent-accent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/40 mb-2 uppercase tracking-widest">Gender</label>
                <div className="grid grid-cols-2 gap-4">
                  {['boy', 'girl'].map(g => (
                    <button 
                      key={g}
                      onClick={() => setTraits({ ...traits, gender: g })}
                      className={cn(
                        "py-4 rounded-2xl border transition-all capitalize font-bold",
                        traits.gender === g ? "border-accent bg-accent/10 text-accent" : "border-white/10 text-white/40 hover:bg-white/5"
                      )}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h2 className="text-2xl font-display font-bold mb-6 text-gradient">Appearance</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-white/40 mb-2 uppercase tracking-widest">Hair Style</label>
                <input 
                  type="text" 
                  value={traits.hairStyle} 
                  onChange={e => setTraits({ ...traits, hairStyle: e.target.value })}
                  placeholder="e.g. short curly brown hair"
                  className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-accent outline-none transition-all text-white placeholder:text-white/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/40 mb-2 uppercase tracking-widest">Outfit</label>
                <input 
                  type="text" 
                  value={traits.outfit} 
                  onChange={e => setTraits({ ...traits, outfit: e.target.value })}
                  placeholder="e.g. a yellow raincoat and boots"
                  className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-accent outline-none transition-all text-white placeholder:text-white/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/40 mb-2 uppercase tracking-widest">Reference Image (Optional)</label>
                <div className="flex items-center gap-4">
                  <label className="flex-1 flex flex-col items-center justify-center px-6 py-8 rounded-2xl bg-white/5 border border-dashed border-white/20 hover:border-accent transition-all cursor-pointer group">
                    {referenceImage ? (
                      <div className="relative w-full aspect-video rounded-xl overflow-hidden">
                        <img src={referenceImage} alt="Reference" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <p className="text-xs font-bold text-white uppercase tracking-widest">Change Image</p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-white/20 mb-2 group-hover:text-accent transition-colors" />
                        <p className="text-sm text-white/40 group-hover:text-white transition-colors">Upload a photo of your child</p>
                        <p className="text-[10px] text-white/20 mt-1">Helps AI match their look!</p>
                      </>
                    )}
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                  {referenceImage && (
                    <button 
                      onClick={() => { setReferenceImage(null); setTraits(prev => ({ ...prev, referenceImage: undefined })); }}
                      className="p-3 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h2 className="text-2xl font-display font-bold mb-6 text-gradient">Preview & Save</h2>
            <div className="flex flex-col items-center gap-8">
              <div className="w-64 h-64 rounded-[2.5rem] bg-white/5 border border-white/10 shadow-2xl overflow-hidden flex items-center justify-center relative group">
                {portrait ? (
                  <img src={portrait} alt="Hero Portrait" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                ) : (
                  <div className="text-center p-6">
                    <Sparkles className="w-12 h-12 text-white/10 mx-auto mb-2" />
                    <p className="text-sm text-white/20">Generate or upload an avatar</p>
                  </div>
                )}
                {loading && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-accent" />
                  </div>
                )}
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
                <Button 
                  onClick={generatePreview} 
                  isLoading={loading} 
                  variant="primary"
                  className="flex-1"
                >
                  <Wand2 className="w-5 h-5" /> Generate AI Portrait
                </Button>
                
                <label className="flex-1">
                  <div className="w-full h-full px-6 py-3 rounded-full font-display font-bold transition-all flex items-center justify-center gap-2 bg-white/5 border border-white/10 text-white hover:bg-white/10 cursor-pointer text-center">
                    <Upload className="w-5 h-5" /> Upload Avatar
                  </div>
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                </label>
              </div>

              {portrait && (
                <button 
                  onClick={() => setPortrait(null)}
                  className="text-xs font-black text-red-500 uppercase tracking-widest hover:underline"
                >
                  Clear Portrait
                </button>
              )}
            </div>
          </motion.div>
        )}

        <div className="mt-12 flex justify-between">
          {step > 1 ? (
            <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>
          ) : <div />}
          
          {step < 3 ? (
            <Button onClick={() => setStep(step + 1)} disabled={!traits.name}>Next Step</Button>
          ) : (
            <Button onClick={saveCharacter} disabled={!portrait} isLoading={loading}>Save Hero</Button>
          )}
        </div>
      </Card>
    </div>
  );
};

const StoryCreator = ({ characters, voiceProfiles, onComplete, onCancel, initialTemplateId }: { characters: Character[], voiceProfiles: VoiceProfile[], onComplete: () => void, onCancel: () => void, initialTemplateId?: string }) => {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);
  const [previewAudio, setPreviewAudio] = useState<HTMLAudioElement | null>(null);
  const [config, setConfig] = useState({
    heroId: characters[0]?.id || '',
    theme: initialTemplateId ? TEMPLATES.find(t => t.id === initialTemplateId)?.theme || THEMES[0].id : THEMES[0].id,
    ageGroup: AGE_GROUPS[0].id,
    voice: VOICES[0].id,
    language: LANGUAGES[0].id,
    artStyle: ART_STYLES[0].id,
    length: 5,
    moral: initialTemplateId ? TEMPLATES.find(t => t.id === initialTemplateId)?.moral || '' : '',
    isInteractive: false,
    templateId: initialTemplateId || ''
  });

  const playVoicePreview = async (voiceId: string, isCloned: boolean) => {
    if (previewAudio) {
      previewAudio.pause();
      setPreviewAudio(null);
    }
    
    if (previewingVoiceId === voiceId) {
      setPreviewingVoiceId(null);
      return;
    }

    setPreviewingVoiceId(voiceId);
    try {
      let audioUrl = '';
      if (isCloned) {
        const profile = voiceProfiles.find(v => v.id === voiceId);
        audioUrl = profile?.sample_url || '';
      } else {
        // Generate a short preview for prebuilt voices
        audioUrl = await geminiService.generateSpeech("Hello! I am ready to tell your story.", voiceId, config.language);
      }

      if (!audioUrl) return;

      const audio = new Audio(audioUrl);
      audio.onended = () => setPreviewingVoiceId(null);
      audio.onerror = () => {
        setPreviewingVoiceId(null);
        console.error("Preview failed");
      };
      await audio.play();
      setPreviewAudio(audio);
    } catch (err) {
      console.error("Failed to play preview:", err);
      setPreviewingVoiceId(null);
    }
  };

  useEffect(() => {
    return () => {
      if (previewAudio) previewAudio.pause();
    };
  }, [previewAudio]);

  const createStory = async (asDraft: boolean = false) => {
    setLoading(true);
    setStatus('Generating story outline...');
    try {
      const hero = characters.find(c => c.id === config.heroId);
      if (!hero) return;

      const heroTraits: CharacterTraits = {
        name: hero.name,
        age: hero.age,
        gender: hero.gender,
        skinTone: hero.skin_tone,
        hairStyle: hero.hair_style,
        outfit: hero.outfit_description,
        personality: JSON.parse(hero.personality_traits),
        referenceImage: hero.reference_image_url
      };

      const artStyle = ART_STYLES.find(s => s.id === config.artStyle) || ART_STYLES[0];

      const generated = await geminiService.generateStory(
        heroTraits, 
        config.theme, 
        config.ageGroup, 
        config.length, 
        artStyle.prompt,
        config.moral,
        config.isInteractive
      );
      
      const storyId = crypto.randomUUID();
      await fetch('/api/stories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: storyId,
          title: generated.title,
          theme: config.theme,
          hero_character_id: config.heroId,
          age_group: config.ageGroup,
          voice: config.voice,
          language: config.language,
          art_style: config.artStyle,
          total_pages: config.length, // Use config.length instead of generated.pages.length
          status: asDraft ? 'draft' : 'published',
          is_interactive: config.isInteractive,
          template_id: config.templateId
        })
      });

      // If interactive, we only generate the first page initially to allow branching
      const pagesToGenerate = config.isInteractive ? [generated.pages[0]] : generated.pages;

      for (let i = 0; i < pagesToGenerate.length; i++) {
        const page = pagesToGenerate[i];
        const pageId = crypto.randomUUID();
        setProgress(Math.round(((i + 0.1) / generated.pages.length) * 100));
        setStatus(`Illustrating page ${i + 1}...`);
        
        const illustrationUrl = await geminiService.generateIllustration(page.illustrationPrompt, heroTraits, artStyle.prompt);
        
        setStatus(`Recording narration for page ${i + 1}...`);
        const voiceProfile = voiceProfiles.find(v => v.id === config.voice);
        const audioUrl = await geminiService.generateSpeech(page.text, config.voice, config.language, voiceProfile?.sample_url);

        await fetch(`/api/stories/${storyId}/pages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: pageId,
            page_number: page.pageNumber,
            text_content: page.text,
            illustration_url: illustrationUrl,
            audio_url: audioUrl,
            choices: page.choices
          })
        });
        
        setProgress(Math.round(((i + 1) / generated.pages.length) * 100));
      }

      onComplete();
    } catch (error) {
      console.error(error);
      alert("Failed to create story.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-[#050505] z-50 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-full max-w-md">
          <motion.div 
            animate={{ 
              scale: [1, 1.1, 1],
              boxShadow: ["0 0 20px rgba(204,255,0,0.1)", "0 0 50px rgba(204,255,0,0.3)", "0 0 20px rgba(204,255,0,0.1)"]
            }} 
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-32 h-32 bg-accent/10 rounded-[2.5rem] flex items-center justify-center mx-auto mb-10 border border-accent/20"
          >
            <Sparkles className="w-16 h-16 text-accent" />
          </motion.div>
          <h2 className="text-4xl font-display font-bold mb-4 text-gradient">Creating Magic...</h2>
          <p className="text-white/40 mb-10 text-lg">{status}</p>
          <div className="h-3 bg-white/5 rounded-full overflow-hidden mb-4 border border-white/10">
            <motion.div 
              className="h-full bg-accent shadow-[0_0_15px_rgba(204,255,0,0.5)]"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs font-black text-accent uppercase tracking-[0.3em]">{progress}% Complete</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-12 px-6">
      <div className="flex items-center gap-6 mb-12">
        <button onClick={onCancel} className="p-3 hover:bg-white/5 rounded-full transition-colors border border-white/10">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-4xl font-display font-bold text-gradient">New Adventure</h1>
      </div>

      <div className="grid md:grid-cols-2 gap-10">
        <div className="space-y-10">
          <Card className="p-8 glass">
            <h2 className="text-xl font-display font-bold mb-6 text-white/60 uppercase tracking-widest text-xs">Choose Hero</h2>
            <div className="grid grid-cols-2 gap-4">
              {characters.map(c => (
                <button 
                  key={c.id}
                  onClick={() => setConfig({ ...config, heroId: c.id })}
                  className={cn(
                    "p-4 rounded-[1.5rem] border transition-all text-left flex items-center gap-4 group",
                    config.heroId === c.id ? "border-accent bg-accent/10" : "border-white/5 bg-white/5 hover:bg-white/10"
                  )}
                >
                  <img src={c.portrait_url} className="w-12 h-12 rounded-xl object-cover" />
                  <span className={cn("font-bold text-sm truncate", config.heroId === c.id ? "text-accent" : "text-white/40")}>{c.name}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-8 glass">
            <h2 className="text-xl font-display font-bold mb-6 text-white/60 uppercase tracking-widest text-xs">Theme</h2>
            <div className="grid grid-cols-2 gap-4">
              {THEMES.map(t => (
                <button 
                  key={t.id}
                  onClick={() => setConfig({ ...config, theme: t.id })}
                  className={cn(
                    "p-4 rounded-[1.5rem] border transition-all text-left flex items-center gap-4",
                    config.theme === t.id ? "border-accent bg-accent/10" : "border-white/5 bg-white/5 hover:bg-white/10"
                  )}
                >
                  <span className="text-2xl">{t.icon}</span>
                  <span className={cn("font-bold text-sm", config.theme === t.id ? "text-accent" : "text-white/40")}>{t.name}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-8 glass">
            <h2 className="text-xl font-display font-bold mb-6 text-white/60 uppercase tracking-widest text-xs">Art Style</h2>
            <div className="grid grid-cols-1 gap-3">
              {ART_STYLES.map(s => (
                <button 
                  key={s.id}
                  onClick={() => setConfig({ ...config, artStyle: s.id })}
                  className={cn(
                    "p-4 rounded-2xl border transition-all text-left flex items-center gap-4",
                    config.artStyle === s.id ? "border-accent bg-accent/10" : "border-white/5 bg-white/5 hover:bg-white/10"
                  )}
                >
                  <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center text-2xl",
                    config.artStyle === s.id ? "bg-accent text-black" : "bg-white/5 text-white/40"
                  )}>
                    {s.id === 'pixar' && '🎬'}
                    {s.id === 'watercolor' && '🎨'}
                    {s.id === 'comic' && '💥'}
                    {s.id === 'storybook' && '📖'}
                    {s.id === 'anime' && '🎌'}
                  </div>
                  <div>
                    <div className={cn("font-bold text-sm", config.artStyle === s.id ? "text-accent" : "text-white")}>{s.name}</div>
                    <div className="text-[10px] text-white/40">{s.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-10">
          <Card className="p-8 glass">
            <h2 className="text-xl font-display font-bold mb-6 text-white/60 uppercase tracking-widest text-xs">Settings</h2>
            <div className="space-y-8">
              <div>
                <label className="block text-sm font-bold text-white/20 mb-3 uppercase tracking-widest">Age Group</label>
                <select 
                  value={config.ageGroup}
                  onChange={e => setConfig({ ...config, ageGroup: e.target.value })}
                  className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white font-bold appearance-none cursor-pointer hover:bg-white/10 transition-colors"
                >
                  {AGE_GROUPS.map(a => <option key={a.id} value={a.id} className="bg-stone-900">{a.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-white/20 mb-3 uppercase tracking-widest">Language</label>
                <select 
                  value={config.language}
                  onChange={e => setConfig({ ...config, language: e.target.value })}
                  className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white font-bold appearance-none cursor-pointer hover:bg-white/10 transition-colors"
                >
                  {LANGUAGES.map(l => <option key={l.id} value={l.id} className="bg-stone-900">{l.name}</option>)}
                </select>
              </div>
              <div className="space-y-4">
                <label className="block text-sm font-bold text-white/20 mb-1 uppercase tracking-widest">Narrator Voice</label>
                <div className="grid gap-3 max-h-[400px] overflow-y-auto pr-2 no-scrollbar">
                  <div className="text-[10px] font-black text-white/20 uppercase tracking-widest mt-2">AI Narrators</div>
                  {VOICES.map(v => (
                    <div 
                      key={v.id}
                      className={cn(
                        "p-4 rounded-2xl border transition-all flex items-center justify-between group cursor-pointer",
                        config.voice === v.id ? "border-accent bg-accent/10" : "border-white/5 bg-white/5 hover:bg-white/10"
                      )}
                      onClick={() => setConfig({ ...config, voice: v.id })}
                    >
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                          config.voice === v.id ? "bg-accent text-black" : "bg-white/5 text-white/40 group-hover:bg-white/10"
                        )}>
                          <Volume2 className="w-5 h-5" />
                        </div>
                        <div>
                          <div className={cn("font-bold text-sm", config.voice === v.id ? "text-accent" : "text-white")}>{v.name}</div>
                          <div className="text-[10px] text-white/40">{v.description}</div>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          playVoicePreview(v.id, false);
                        }}
                        className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center transition-all",
                          previewingVoiceId === v.id ? "bg-accent text-black" : "bg-white/5 text-white/40 hover:bg-white/10"
                        )}
                      >
                        {previewingVoiceId === v.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 ml-0.5" />}
                      </button>
                    </div>
                  ))}

                  {voiceProfiles.length > 0 && (
                    <>
                      <div className="text-[10px] font-black text-white/20 uppercase tracking-widest mt-4">Your Cloned Voices</div>
                      {voiceProfiles.map(v => (
                        <div 
                          key={v.id}
                          className={cn(
                            "p-4 rounded-2xl border transition-all flex items-center justify-between group cursor-pointer",
                            config.voice === v.id ? "border-accent bg-accent/10" : "border-white/5 bg-white/5 hover:bg-white/10"
                          )}
                          onClick={() => setConfig({ ...config, voice: v.id })}
                        >
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                              config.voice === v.id ? "bg-accent text-black" : "bg-white/5 text-white/40 group-hover:bg-white/10"
                            )}>
                              <Mic className="w-5 h-5" />
                            </div>
                            <div>
                              <div className={cn("font-bold text-sm", config.voice === v.id ? "text-accent" : "text-white")}>{v.name}</div>
                              <div className="text-[10px] text-white/40">Custom Cloned Voice</div>
                            </div>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              playVoicePreview(v.id, true);
                            }}
                            className={cn(
                              "w-10 h-10 rounded-full flex items-center justify-center transition-all",
                              previewingVoiceId === v.id ? "bg-accent text-black" : "bg-white/5 text-white/40 hover:bg-white/10"
                            )}
                          >
                            {previewingVoiceId === v.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 ml-0.5" />}
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-white/20 mb-3 uppercase tracking-widest">Story Length ({config.length} pages)</label>
                <input 
                  type="range" min="3" max="10" 
                  value={config.length}
                  onChange={e => setConfig({ ...config, length: parseInt(e.target.value) })}
                  className="w-full accent-accent"
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/10">
                <div>
                  <div className="font-bold text-white">Interactive Adventure</div>
                  <div className="text-xs text-white/40">Add choices for the reader</div>
                </div>
                <button 
                  onClick={() => setConfig({ ...config, isInteractive: !config.isInteractive })}
                  className={cn(
                    "w-12 h-6 rounded-full transition-colors relative",
                    config.isInteractive ? "bg-accent" : "bg-white/10"
                  )}
                >
                  <motion.div 
                    animate={{ x: config.isInteractive ? 24 : 4 }}
                    className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-lg"
                  />
                </button>
              </div>

              <div>
                <label className="block text-sm font-bold text-white/20 mb-3 uppercase tracking-widest">Moral Lesson (Optional)</label>
                <input 
                  type="text" 
                  value={config.moral}
                  onChange={e => setConfig({ ...config, moral: e.target.value })}
                  placeholder="e.g. sharing is caring"
                  className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white placeholder:text-white/20 font-bold"
                />
              </div>
            </div>
          </Card>

          <div className="flex gap-4">
            <Button 
              onClick={() => createStory(true)} 
              variant="outline" 
              className="flex-1"
              isLoading={loading}
            >
              Save as Draft
            </Button>
            <Button 
              onClick={() => createStory(false)} 
              variant="primary" 
              className="flex-1"
              isLoading={loading}
              disabled={!config.heroId}
            >
              <Sparkles className="w-5 h-5" /> Create Story
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const VoiceCloner = ({ onComplete, onCancel }: { onComplete: () => void, onCancel: () => void }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          setAudioUrl(reader.result as string);
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Failed to start recording:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const saveProfile = async () => {
    if (!audioUrl || !name) return;
    setLoading(true);
    try {
      await fetch('/api/voice-profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: crypto.randomUUID(),
          name,
          sample_url: audioUrl
        })
      });
      onComplete();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-12 px-6">
      <div className="flex items-center gap-6 mb-12">
        <button onClick={onCancel} className="p-3 hover:bg-white/5 rounded-full transition-colors border border-white/10">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-4xl font-display font-bold text-gradient">Voice Lab</h1>
      </div>

      <Card className="p-10 glass space-y-10">
        <div className="text-center space-y-4">
          <div className="w-24 h-24 bg-accent/10 rounded-full flex items-center justify-center mx-auto border border-accent/20">
            <Volume2 className={cn("w-12 h-12 text-accent", isRecording && "animate-pulse")} />
          </div>
          <h2 className="text-2xl font-display font-bold">Clone Your Voice</h2>
          <p className="text-white/40 max-w-sm mx-auto">
            Record a short sample of your voice (10-15 seconds) so we can use it to narrate stories for your children.
          </p>
        </div>

        <div className="space-y-6">
          <input 
            type="text"
            placeholder="Voice Name (e.g. Dad's Voice)"
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 outline-none text-white font-bold placeholder:text-white/20"
          />

          <div className="flex flex-col items-center gap-6">
            {!audioUrl ? (
              <button
                onClick={isRecording ? stopRecording : startRecording}
                className={cn(
                  "w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-lg",
                  isRecording ? "bg-red-500 text-white animate-pulse" : "bg-accent text-black hover:scale-110"
                )}
              >
                {isRecording ? <Pause className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
              </button>
            ) : (
              <div className="w-full space-y-6">
                <audio src={audioUrl} controls className="w-full" />
                <Button variant="outline" onClick={() => setAudioUrl(null)} className="w-full">
                  Record Again
                </Button>
              </div>
            )}
          </div>
        </div>

        <Button 
          onClick={saveProfile} 
          disabled={!audioUrl || !name} 
          isLoading={loading}
          className="w-full py-5 text-xl"
        >
          Save Voice Profile
        </Button>
      </Card>
    </div>
  );
};

const StoryReader = ({ storyId, voiceProfiles, onBack }: { storyId: string, voiceProfiles: VoiceProfile[], onBack: () => void }) => {
  const [story, setStory] = useState<FullStory | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [audioProgress, setAudioProgress] = useState(0);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isGeneratingNextPage, setIsGeneratingNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [autoPlayNext, setAutoPlayNext] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [volume, setVolume] = useState(1);

  const autoPlayRef = useRef(false);
  useEffect(() => {
    autoPlayRef.current = autoPlayNext;
  }, [autoPlayNext]);

  useEffect(() => {
    fetch(`/api/stories/${storyId}`)
      .then(res => res.json())
      .then(data => {
        setStory(data);
        setLoading(false);
      });
  }, [storyId]);

  const playAudio = async () => {
    if (!story) return;
    const page = story.pages[currentPage];
    if (!page.audio_url) {
      console.error("No audio URL for this page");
      return;
    }

    // Stop and cleanup previous audio
    if (audio) {
      audio.pause();
      if (audio.src.startsWith('blob:')) {
        URL.revokeObjectURL(audio.src);
      }
      audio.src = "";
    }

    try {
      console.log("Preparing audio playback. URL length:", page.audio_url.length);
      
      let blob: Blob;
      if (page.audio_url.startsWith('data:')) {
        try {
          const parts = page.audio_url.split(',');
          const mimeMatch = parts[0].match(/:(.*?);/);
          const mimeType = mimeMatch ? mimeMatch[1] : 'audio/wav';
          const base64Data = parts[1];
          
          const binaryString = atob(base64Data);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          blob = new Blob([bytes], { type: mimeType });
        } catch (decodeErr) {
          console.error("Failed to decode data URL:", decodeErr);
          // Fallback to fetch if manual decoding fails
          const response = await fetch(page.audio_url);
          blob = await response.blob();
        }
      } else {
        const response = await fetch(page.audio_url);
        if (!response.ok) throw new Error(`Failed to fetch audio: ${response.statusText}`);
        blob = await response.blob();
      }
      
      const blobUrl = URL.createObjectURL(blob);
      const newAudio = new Audio();
      
      newAudio.onplay = () => setIsPlaying(true);
      newAudio.onpause = () => setIsPlaying(false);
      
      newAudio.onended = () => {
        setIsPlaying(false);
        setAudioProgress(0);
        URL.revokeObjectURL(blobUrl);
        if (autoPlayRef.current && story && currentPage < story.total_pages - 1 && !story.is_interactive) {
          setCurrentPage(prev => prev + 1);
          // The useEffect on currentPage will handle starting the next audio if autoPlayNext is true
        }
      };
      
      newAudio.onerror = () => {
        const error = newAudio.error;
        console.error("Audio element error:", error?.message, "Code:", error?.code);
        setIsPlaying(false);
        URL.revokeObjectURL(blobUrl);
      };

      newAudio.ontimeupdate = () => {
        if (newAudio.duration) {
          setAudioProgress((newAudio.currentTime / newAudio.duration) * 100);
        }
      };

      newAudio.src = blobUrl;
      newAudio.playbackRate = playbackSpeed;
      newAudio.volume = volume;
      
      // Wait for metadata to be loaded so we have duration
      await new Promise((resolve, reject) => {
        newAudio.onloadedmetadata = resolve;
        newAudio.onerror = () => reject(new Error("Failed to load audio metadata"));
        // Timeout after 5 seconds
        setTimeout(() => reject(new Error("Audio load timeout")), 5000);
      });

      await newAudio.play();
      setAudio(newAudio);
    } catch (err) {
      console.error("Playback failed:", err);
      setIsPlaying(false);
      alert("Playback failed: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  const regenerateNarration = async () => {
    if (!story) return;
    setIsRegenerating(true);
    try {
      const page = story.pages[currentPage];
      const voiceProfile = voiceProfiles.find(v => v.id === story.voice);
      const newAudioUrl = await geminiService.generateSpeech(page.text_content, story.voice, story.language, voiceProfile?.sample_url);
      
      // Update local state
      const updatedPages = [...story.pages];
      updatedPages[currentPage] = { ...page, audio_url: newAudioUrl };
      setStory({ ...story, pages: updatedPages });

      // Update DB
      await fetch(`/api/stories/${story.id}/pages/${page.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio_url: newAudioUrl })
      });

      // Play the new audio
      setTimeout(() => playAudio(), 100);
    } catch (err) {
      console.error("Failed to regenerate narration:", err);
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (audio) {
      const seekTime = (parseFloat(e.target.value) / 100) * audio.duration;
      audio.currentTime = seekTime;
      setAudioProgress(parseFloat(e.target.value));
    }
  };

  const handleChoice = async (choiceText: string) => {
    if (!story) return;
    
    const nextPageNumber = currentPage + 2;
    const existingNextPage = story.pages.find(p => p.page_number === nextPageNumber);
    
    if (existingNextPage) {
      setCurrentPage(currentPage + 1);
      return;
    }

    if (nextPageNumber > story.total_pages) return;

    setIsGeneratingNextPage(true);
    try {
      const heroTraits: CharacterTraits = {
        name: story.character.name,
        age: story.character.age,
        gender: story.character.gender,
        skinTone: story.character.skin_tone,
        hairStyle: story.character.hair_style,
        outfit: story.character.outfit_description,
        personality: JSON.parse(story.character.personality_traits),
        referenceImage: story.character.reference_image_url
      };

      const isLastPage = nextPageNumber === story.total_pages;
      const artStyle = ART_STYLES.find(s => s.id === story.art_style) || ART_STYLES[0];
      
      const generatedPage = await geminiService.generateNextPage(
        heroTraits,
        { title: story.title, previousPages: story.pages },
        choiceText,
        isLastPage,
        artStyle.prompt
      );

      const pageId = crypto.randomUUID();
      const illustrationUrl = await geminiService.generateIllustration(generatedPage.illustrationPrompt, heroTraits, artStyle.prompt);
      const voiceProfile = voiceProfiles.find(v => v.id === story.voice);
      const audioUrl = await geminiService.generateSpeech(generatedPage.text, story.voice, story.language, voiceProfile?.sample_url);

      const newPage: StoryPage = {
        id: pageId,
        story_id: story.id,
        page_number: nextPageNumber,
        text_content: generatedPage.text,
        illustration_url: illustrationUrl,
        audio_url: audioUrl,
        choices: generatedPage.choices ? JSON.stringify(generatedPage.choices) : undefined
      };

      await fetch(`/api/stories/${story.id}/pages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: pageId,
          page_number: nextPageNumber,
          text_content: generatedPage.text,
          illustration_url: illustrationUrl,
          audio_url: audioUrl,
          choices: generatedPage.choices
        })
      });

      setStory({
        ...story,
        pages: [...story.pages, newPage]
      });
      setCurrentPage(currentPage + 1);
    } catch (err) {
      console.error("Failed to generate next page:", err);
      alert("Something went wrong while generating the next part of your story.");
    } finally {
      setIsGeneratingNextPage(false);
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      audio?.pause();
      setIsPlaying(false);
    } else {
      playAudio();
    }
  };

  useEffect(() => {
    return () => {
      audio?.pause();
    };
  }, [audio]);

  useEffect(() => {
    if (audio) {
      audio.pause();
      if (audio.src.startsWith('blob:')) {
        URL.revokeObjectURL(audio.src);
      }
      audio.src = "";
    }
    setIsPlaying(false);
    setAudioProgress(0);
    
    // Auto-play next page if enabled
    if (autoPlayNext && story && story.pages[currentPage]) {
      setTimeout(() => playAudio(), 500);
    }
  }, [currentPage]);

  const skipAudio = (seconds: number) => {
    if (audio) {
      audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + seconds));
    }
  };

  useEffect(() => {
    if (audio) {
      audio.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed, audio]);

  useEffect(() => {
    if (audio) {
      audio.volume = volume;
    }
  }, [volume, audio]);

  if (loading || !story) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin text-accent" /></div>;

  const page = story.pages[currentPage];

  return (
    <div className="fixed inset-0 bg-[#050505] z-50 flex flex-col">
      <div className="p-6 flex justify-between items-center text-white bg-black/40 backdrop-blur-2xl border-b border-white/5">
        <button onClick={onBack} className="p-3 hover:bg-white/5 rounded-full transition-colors border border-white/10">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="font-display font-bold text-2xl truncate px-6 text-gradient">{story.title}</h2>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className={cn(
              "p-3 rounded-full transition-all border",
              showSettings ? "bg-accent text-black border-accent" : "hover:bg-white/5 text-white border-white/10"
            )}
          >
            <Settings className="w-6 h-6" />
          </button>
          <span className="text-sm font-black bg-accent text-black px-4 py-2 rounded-full uppercase tracking-widest">
            {currentPage + 1} / {story.total_pages}
          </span>
        </div>
      </div>

      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-24 right-6 z-50 w-64 glass p-6 rounded-3xl border border-white/10 shadow-2xl"
          >
            <h3 className="text-sm font-black text-white/40 uppercase tracking-widest mb-4">Reader Settings</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-white text-sm font-bold">Auto-play Next</span>
                <button 
                  onClick={() => setAutoPlayNext(!autoPlayNext)}
                  className={cn(
                    "w-10 h-5 rounded-full transition-colors relative",
                    autoPlayNext ? "bg-accent" : "bg-white/10"
                  )}
                >
                  <motion.div 
                    animate={{ x: autoPlayNext ? 20 : 4 }}
                    className="absolute top-1 w-3 h-3 bg-white rounded-full"
                  />
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-white text-sm font-bold">Playback Speed</span>
                  <span className="text-accent text-xs font-black">{playbackSpeed}x</span>
                </div>
                <div className="flex gap-2">
                  {[0.75, 1, 1.25, 1.5].map(speed => (
                    <button
                      key={speed}
                      onClick={() => setPlaybackSpeed(speed)}
                      className={cn(
                        "flex-1 py-2 rounded-xl text-[10px] font-black transition-all border",
                        playbackSpeed === speed 
                          ? "bg-accent text-black border-accent" 
                          : "bg-white/5 text-white/40 border-white/10 hover:bg-white/10"
                      )}
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-white text-sm font-bold">Volume</span>
                  <div className="flex items-center gap-1">
                    {volume === 0 ? <VolumeX className="w-3 h-3 text-white/40" /> : <Volume2 className="w-3 h-3 text-accent" />}
                    <span className="text-accent text-xs font-black">{Math.round(volume * 100)}%</span>
                  </div>
                </div>
                <input 
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={e => setVolume(parseFloat(e.target.value))}
                  className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-accent"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 relative overflow-hidden flex items-center justify-center p-6 md:p-12">
        <AnimatePresence mode="wait">
          <motion.div 
            key={currentPage}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.05, y: -20 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-6xl aspect-[16/9] glass rounded-[3rem] overflow-hidden flex flex-col md:flex-row shadow-[0_0_100px_rgba(0,0,0,0.5)]"
          >
            <div className="flex-1 relative group">
              <img src={page.illustration_url} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={`Page ${currentPage + 1}`} />
              <div className="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent md:hidden" />
            </div>
            <div className="w-full md:w-[450px] p-10 md:p-16 flex flex-col justify-center bg-black/40 backdrop-blur-3xl border-l border-white/5">
              <p className="text-2xl md:text-3xl font-display leading-tight text-white mb-12">
                {page.text_content}
              </p>

              {page.choices && (
                <div className="grid gap-4 mb-12">
                  {JSON.parse(page.choices).map((choice: any, idx: number) => (
                    <button
                      key={idx}
                      disabled={isGeneratingNextPage}
                      onClick={() => handleChoice(choice.text)}
                      className="p-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold text-left hover:bg-accent hover:text-black transition-all group flex items-center justify-between disabled:opacity-50"
                    >
                      <span className="flex items-center gap-3">
                        {isGeneratingNextPage && <Loader2 className="w-4 h-4 animate-spin" />}
                        {choice.text}
                      </span>
                      <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-auto flex flex-col gap-6">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => skipAudio(-10)}
                      className="w-12 h-12 rounded-full bg-white/5 text-white flex items-center justify-center hover:bg-white/10 transition-colors border border-white/10"
                      title="Skip back 10s"
                    >
                      <RotateCcw className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={togglePlay}
                      className="w-20 h-20 rounded-full bg-accent text-black flex items-center justify-center hover:scale-110 transition-transform shadow-[0_0_40px_rgba(204,255,0,0.3)] shrink-0"
                    >
                      {isPlaying ? <Pause className="w-10 h-10" /> : <Play className="w-10 h-10 ml-1" />}
                    </button>
                    <button 
                      onClick={() => skipAudio(10)}
                      className="w-12 h-12 rounded-full bg-white/5 text-white flex items-center justify-center hover:bg-white/10 transition-colors border border-white/10"
                      title="Skip forward 10s"
                    >
                      <RotateCw className="w-5 h-5" />
                    </button>
                  </div>
                  
                  <div className="flex flex-col gap-1">
                    <div className="text-[10px] font-black text-white/20 uppercase tracking-widest">Speed</div>
                    <div className="flex gap-1">
                      {[0.75, 1, 1.25, 1.5].map(speed => (
                        <button
                          key={speed}
                          onClick={() => setPlaybackSpeed(speed)}
                          className={cn(
                            "px-3 py-1 rounded-lg text-[10px] font-black transition-all border",
                            playbackSpeed === speed 
                              ? "bg-accent text-black border-accent" 
                              : "bg-white/5 text-white/40 border-white/10 hover:bg-white/10"
                          )}
                        >
                          {speed}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 ml-auto">
                    <div className="text-[10px] font-black text-white/20 uppercase tracking-widest text-right">Auto-play</div>
                    <button 
                      onClick={() => setAutoPlayNext(!autoPlayNext)}
                      className={cn(
                        "px-4 py-1 rounded-lg text-[10px] font-black transition-all border flex items-center gap-2",
                        autoPlayNext 
                          ? "bg-accent text-black border-accent" 
                          : "bg-white/5 text-white/40 border-white/10 hover:bg-white/10"
                      )}
                    >
                      <Zap className={cn("w-3 h-3", autoPlayNext ? "animate-pulse" : "opacity-40")} />
                      {autoPlayNext ? "ON" : "OFF"}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] mb-3">Narration</div>
                    <div className="relative group">
                      <input 
                        type="range"
                        min="0"
                        max="100"
                        step="0.1"
                        value={audioProgress}
                        onChange={handleSeek}
                        className="w-full h-1.5 bg-white/5 rounded-full appearance-none cursor-pointer accent-accent border border-white/10"
                      />
                      <motion.div 
                        className="absolute top-0 left-0 h-1.5 bg-accent shadow-[0_0_10px_rgba(204,255,0,0.5)] rounded-full pointer-events-none"
                        style={{ width: `${audioProgress}%` }}
                      />
                    </div>
                  </div>
                  <button 
                    onClick={regenerateNarration}
                    disabled={isRegenerating}
                    className="flex flex-col items-center gap-1 group"
                    title="Regenerate Narration"
                  >
                    <div className="w-12 h-12 rounded-full bg-white/5 text-white flex items-center justify-center hover:bg-accent hover:text-black transition-all border border-white/10 group-hover:shadow-[0_0_20px_rgba(204,255,0,0.3)]">
                      {isRegenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
                    </div>
                    <span className="text-[8px] font-black text-white/20 uppercase tracking-widest group-hover:text-accent transition-colors">Regen</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        <button 
          onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
          disabled={currentPage === 0}
          className="absolute left-8 p-5 glass hover:bg-white/10 text-white rounded-full disabled:opacity-0 transition-all border-white/10"
        >
          <ChevronLeft className="w-10 h-10" />
        </button>
        <button 
          onClick={() => setCurrentPage(Math.min(story.total_pages - 1, currentPage + 1))}
          disabled={currentPage === story.total_pages - 1}
          className="absolute right-8 p-5 glass hover:bg-white/10 text-white rounded-full disabled:opacity-0 transition-all border-white/10"
        >
          <ChevronRight className="w-10 h-10" />
        </button>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [view, setView] = useState<'dashboard' | 'builder' | 'creator' | 'reader' | 'cloner'>('dashboard');
  const [stories, setStories] = useState<Story[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfile[]>([]);
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingStory, setEditingStory] = useState<Story | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [storiesRes, charsRes, voicesRes] = await Promise.all([
        fetch('/api/stories'),
        fetch('/api/characters'),
        fetch('/api/voice-profiles')
      ]);
      setStories(await storiesRes.json());
      setCharacters(await charsRes.json());
      setVoiceProfiles(await voicesRes.json());
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    // Check for shared story link
    const params = new URLSearchParams(window.location.search);
    const sharedStoryId = params.get('story');
    if (sharedStoryId) {
      setSelectedStoryId(sharedStoryId);
      setView('reader');
    }
  }, []);

  const deleteStory = async (id: string) => {
    if (!confirm("Are you sure you want to delete this story?")) return;
    try {
      await fetch(`/api/stories/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const saveEditedStory = async () => {
    if (!editingStory) return;
    try {
      await fetch(`/api/stories/${editingStory.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title: editingStory.title,
          theme: editingStory.theme
        })
      });
      setEditingStory(null);
      fetchData();
    } catch (error) {
      console.error(error);
      alert("Failed to update story.");
    }
  };

  const isDashboard = view === 'dashboard';

  return (
    <div className="min-h-screen pb-20">
      {view === 'builder' && (
        <CharacterBuilder onComplete={() => { fetchData(); setView('dashboard'); }} onCancel={() => setView('dashboard')} />
      )}

      {view === 'cloner' && (
        <VoiceCloner onComplete={() => { fetchData(); setView('dashboard'); }} onCancel={() => setView('dashboard')} />
      )}
      
      {view === 'creator' && (
        <StoryCreator 
          characters={characters} 
          voiceProfiles={voiceProfiles}
          initialTemplateId={selectedTemplateId}
          onComplete={() => { fetchData(); setView('dashboard'); setSelectedTemplateId(undefined); }} 
          onCancel={() => { setView('dashboard'); setSelectedTemplateId(undefined); }} 
        />
      )}
      
      {view === 'reader' && selectedStoryId && (
        <StoryReader 
          storyId={selectedStoryId} 
          voiceProfiles={voiceProfiles}
          onBack={() => setView('dashboard')} 
        />
      )}

      {isDashboard && (
        <>
          {/* Header */}
          <header className="sticky top-0 z-30 bg-black/20 backdrop-blur-xl border-b border-white/5">
            <div className="max-w-7xl mx-auto px-6 h-24 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-accent rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(204,255,0,0.2)]">
                  <BookOpen className="text-black w-7 h-7" />
                </div>
                <h1 className="text-3xl font-display font-bold tracking-tighter">StoryWorld</h1>
              </div>
              <div className="flex items-center gap-4">
                <Button variant="outline" className="hidden md:flex" onClick={() => setView('cloner')}>
                  <Volume2 className="w-4 h-4" /> Voice Lab
                </Button>
                <Button variant="outline" className="hidden md:flex" onClick={() => setView('builder')}>
                  <UserIcon className="w-4 h-4" /> My Heroes
                </Button>
                <Button onClick={() => characters.length > 0 ? setView('creator') : setView('builder')}>
                  <Plus className="w-5 h-5" /> Create Story
                </Button>
              </div>
            </div>
          </header>

          <main className="max-w-7xl mx-auto px-6 py-12">
            {/* Hero Section / Welcome */}
            <section className="mb-20 text-center max-w-3xl mx-auto">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-accent text-sm font-bold mb-8"
              >
                <Sparkles className="w-4 h-4" />
                The Future of Storytelling is Here
              </motion.div>
              <h1 className="text-6xl md:text-8xl font-display font-bold mb-8 leading-[0.9] text-gradient">
                Create Magic for Your Little Ones
              </h1>
              <p className="text-xl text-white/40 mb-12 leading-relaxed">
                Personalized AI-powered stories where your child is the hero. 
                Complete with beautiful illustrations and warm narration.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Button className="px-10 py-5 text-xl" onClick={() => characters.length > 0 ? setView('creator') : setView('builder')}>
                  Get Started
                </Button>
                <Button variant="outline" className="px-10 py-5 text-xl" onClick={() => setView('cloner')}>
                  Voice Lab
                </Button>
                <Button variant="outline" className="px-10 py-5 text-xl" onClick={() => setView('builder')}>
                  Meet the Heroes
                </Button>
              </div>
            </section>

            {/* Stats / Quick Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-24">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                whileHover={{ y: -5, scale: 1.02 }}
              >
                <Card className="p-8 glass flex items-center gap-6 group overflow-hidden relative">
                  <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <BookOpen className="w-32 h-32" />
                  </div>
                  <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center group-hover:bg-accent group-hover:text-black transition-all duration-500">
                    <BookOpen className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="text-5xl font-display font-bold mb-1 text-accent">{stories.length}</div>
                    <div className="text-white/40 uppercase tracking-[0.2em] text-[10px] font-black">Stories Created</div>
                  </div>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                whileHover={{ y: -5, scale: 1.02 }}
              >
                <Card className="p-8 glass flex items-center gap-6 group overflow-hidden relative">
                  <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <UserIcon className="w-32 h-32" />
                  </div>
                  <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center group-hover:bg-white group-hover:text-black transition-all duration-500 border border-white/10">
                    <UserIcon className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="text-5xl font-display font-bold mb-1 text-white">{characters.length}</div>
                    <div className="text-white/40 uppercase tracking-[0.2em] text-[10px] font-black">Heroes Ready</div>
                  </div>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                whileHover={{ y: -5, scale: 1.02 }}
              >
                <Card className="p-8 glass flex items-center gap-6 group overflow-hidden relative">
                  <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <ShieldCheck className="w-32 h-32" />
                  </div>
                  <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-black transition-all duration-500 border border-white/10">
                    <ShieldCheck className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="text-5xl font-display font-bold mb-1 text-white">100%</div>
                    <div className="text-white/40 uppercase tracking-[0.2em] text-[10px] font-black">Kid Safe AI</div>
                  </div>
                </Card>
              </motion.div>
            </div>

            {/* Templates Section */}
            <section className="mb-24">
              <div className="flex items-center justify-between mb-10">
                <h2 className="text-4xl font-display font-bold text-gradient">Story Templates</h2>
                <p className="text-white/40 font-medium">Quick start with pre-made themes</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {TEMPLATES.map(t => (
                  <Card 
                    key={t.id} 
                    className="p-8 glass hover:bg-white/10 transition-all cursor-pointer group"
                    onClick={() => {
                      setSelectedTemplateId(t.id);
                      setView('creator');
                    }}
                  >
                    <div className="w-12 h-12 bg-accent/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-accent group-hover:text-black transition-colors">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-display font-bold mb-2 text-white">{t.name}</h3>
                    <p className="text-sm text-white/40 mb-6 line-clamp-2">{t.description}</p>
                    <div className="flex items-center gap-2 text-accent text-xs font-black uppercase tracking-widest">
                      Start Adventure <ChevronRight className="w-4 h-4" />
                    </div>
                  </Card>
                ))}
              </div>
            </section>

            {/* Heroes Section */}
            <section className="mb-20">
              <div className="flex items-center justify-between mb-10">
                <h2 className="text-4xl font-display font-bold text-gradient">My Heroes</h2>
                <button onClick={() => setView('builder')} className="text-accent font-bold hover:underline flex items-center gap-1">
                  Add New <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="flex gap-6 overflow-x-auto pb-8 no-scrollbar">
                {characters.length === 0 && !loading && (
                  <div className="glass rounded-[2.5rem] p-12 text-center flex-1 border-dashed border-white/10">
                    <p className="text-white/20 mb-6 text-lg">No heroes yet! Create one to start your first story.</p>
                    <Button variant="outline" onClick={() => setView('builder')}>Create First Hero</Button>
                  </div>
                )}
                {characters.map(c => (
                  <motion.div 
                    key={c.id}
                    whileHover={{ 
                      y: -10,
                      scale: 1.02,
                      filter: "drop-shadow(0 0 20px rgba(204,255,0,0.15))"
                    }}
                    transition={{ type: "spring", stiffness: 400, damping: 17 }}
                    className="flex-shrink-0 w-56"
                  >
                    <div className="glass p-3 rounded-[2.5rem] text-center group cursor-pointer border border-white/5 hover:border-accent/30 transition-colors">
                      <div className="relative overflow-hidden rounded-[2rem] mb-4 aspect-square">
                        <img src={c.portrait_url} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                      </div>
                      <h3 className="font-display font-bold text-xl truncate px-2 mb-1">{c.name}</h3>
                      <p className="text-sm text-white/30 font-bold uppercase tracking-widest">Age {c.age}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* Library Section */}
            <section>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                <h2 className="text-4xl font-display font-bold text-gradient">Story Library</h2>
                
                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4 flex-1 max-w-2xl justify-end">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                    <input 
                      type="text"
                      placeholder="Search stories by title or theme..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-12 pr-6 py-3 rounded-full bg-white/5 border border-white/10 focus:border-accent outline-none text-sm text-white placeholder:text-white/20 transition-all"
                    />
                  </div>
                  
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-white/40">
                      <div className="w-2 h-2 rounded-full bg-accent" /> {stories.filter(s => s.status === 'published').length} Published
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-white/40">
                      <div className="w-2 h-2 rounded-full bg-white/20" /> {stories.filter(s => s.status === 'draft').length} Drafts
                    </div>
                  </div>
                </div>
              </div>
              
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {[1, 2, 3].map(i => <div key={i} className="h-80 glass rounded-[2.5rem] animate-pulse" />)}
                </div>
              ) : stories.length === 0 ? (
                <div className="glass rounded-[3rem] p-20 text-center">
                  <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-8">
                    <Library className="w-12 h-12 text-white/10" />
                  </div>
                  <h3 className="text-3xl font-display font-bold mb-4">Your library is empty</h3>
                  <p className="text-white/30 mb-10 max-w-md mx-auto text-lg">Create your first AI-powered story and it will appear here for you to read anytime!</p>
                  <Button onClick={() => characters.length > 0 ? setView('creator') : setView('builder')}>
                    Start Your First Adventure
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {stories
                    .filter(s => 
                      s.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                      s.theme.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .map(s => (
                      <motion.div 
                        key={s.id}
                        whileHover={{ y: -12 }}
                        className="group"
                      >
                      <Card className="h-full flex flex-col cursor-pointer glass-hover" onClick={() => { setSelectedStoryId(s.id); setView('reader'); }}>
                        <div className="aspect-[16/10] relative overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent z-10" />
                          
                          {s.status === 'draft' && (
                            <div className="absolute top-6 left-6 z-20 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[10px] font-black text-white uppercase tracking-widest">
                              Draft
                            </div>
                          )}

                          {s.is_interactive && (
                            <div className="absolute top-6 right-6 z-20 px-3 py-1 rounded-full bg-accent text-black text-[10px] font-black uppercase tracking-widest shadow-lg">
                              Interactive
                            </div>
                          )}

                          <div className="absolute bottom-6 left-6 z-20 text-white">
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] bg-accent text-black px-2 py-1 rounded-md mb-3 inline-block">
                              {s.theme}
                            </span>
                            <h3 className="text-2xl font-display font-bold leading-tight">{s.title}</h3>
                          </div>
                          <div className="absolute top-6 right-6 z-20 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                            {s.status === 'published' && (
                              <button 
                                onClick={(e) => { 
                                  e.stopPropagation(); 
                                  const shareUrl = `${window.location.origin}?story=${s.id}`;
                                  navigator.clipboard.writeText(shareUrl);
                                  alert("Story link copied to clipboard!");
                                }}
                                className="p-3 bg-accent/20 hover:bg-accent text-white hover:text-black rounded-full backdrop-blur-xl transition-colors border border-accent/20"
                                title="Share Story"
                              >
                                <Share2 className="w-5 h-5" />
                              </button>
                            )}
                            <button 
                              onClick={(e) => { e.stopPropagation(); setEditingStory(s); }}
                              className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-xl transition-colors border border-white/20"
                              title="Edit Story"
                            >
                              <Pencil className="w-5 h-5" />
                            </button>
                            <button 
                              onClick={(e) => { e.stopPropagation(); deleteStory(s.id); }}
                              className="p-3 bg-red-500/20 hover:bg-red-500 text-white rounded-full backdrop-blur-xl transition-colors border border-red-500/20"
                              title="Delete Story"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                        <div className="p-6 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                              <UserIcon className="w-5 h-5 text-white/20" />
                            </div>
                            <div>
                              <div className="text-[10px] font-bold text-white/20 uppercase tracking-widest">Hero</div>
                              <div className="text-sm font-bold text-white/60">{s.character_name}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] font-bold text-white/20 uppercase tracking-widest">Pages</div>
                            <div className="text-sm font-bold text-white/60">{s.total_pages}</div>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </section>
          </main>
        </>
      )}

      {/* Mobile Nav - Shown everywhere except Reader */}
      {view !== 'reader' && (
        <nav className="fixed bottom-6 left-6 right-6 h-20 glass rounded-[2rem] px-8 md:hidden flex justify-around items-center z-40 border-white/10">
          <button onClick={() => setView('dashboard')} className={cn("p-3 rounded-2xl transition-all", view === 'dashboard' ? "text-accent bg-accent/10" : "text-white/30")}>
            <Library className="w-7 h-7" />
          </button>
          <button onClick={() => setView('creator')} className="w-14 h-14 bg-accent rounded-full flex items-center justify-center text-black shadow-[0_0_30px_rgba(204,255,0,0.3)] -mt-12 border-4 border-[#050505]">
            <Plus className="w-8 h-8" />
          </button>
          <button onClick={() => setView('builder')} className={cn("p-3 rounded-2xl transition-all", view === 'builder' ? "text-accent bg-accent/10" : "text-white/30")}>
            <UserIcon className="w-7 h-7" />
          </button>
        </nav>
      )}

      <AnimatePresence>
        {editingStory && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-lg glass p-8 rounded-[2.5rem] border border-white/10 shadow-2xl"
            >
              <h2 className="text-3xl font-display font-bold mb-8 text-gradient">Edit Story</h2>
              
              <div className="space-y-8">
                <div>
                  <label className="block text-sm font-black text-white/20 uppercase tracking-widest mb-3">Story Title</label>
                  <input 
                    type="text"
                    value={editingStory.title}
                    onChange={(e) => setEditingStory({ ...editingStory, title: e.target.value })}
                    className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-accent outline-none text-white font-bold transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-black text-white/20 uppercase tracking-widest mb-3">Theme</label>
                  <div className="grid grid-cols-2 gap-3">
                    {THEMES.map(t => (
                      <button 
                        key={t.id}
                        onClick={() => setEditingStory({ ...editingStory, theme: t.id })}
                        className={cn(
                          "p-4 rounded-2xl border transition-all text-left flex items-center gap-3",
                          editingStory.theme === t.id ? "border-accent bg-accent/10" : "border-white/5 bg-white/5 hover:bg-white/10"
                        )}
                      >
                        <span className="text-xl">{t.icon}</span>
                        <span className={cn("font-bold text-xs", editingStory.theme === t.id ? "text-accent" : "text-white/40")}>{t.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex gap-4">
                  <Button variant="outline" className="flex-1" onClick={() => setEditingStory(null)}>Cancel</Button>
                  <Button variant="primary" className="flex-1" onClick={saveEditedStory}>Save Changes</Button>
                </div>

                <p className="text-[10px] text-white/20 italic text-center">
                  Note: Editing the theme only updates the story metadata. Existing illustrations and narration will remain unchanged.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <VoiceAssistant />
    </div>
  );
}
