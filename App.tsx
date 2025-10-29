import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Loader, Terminal } from 'lucide-react';

import { Button } from './components/ui/button';
import { Textarea } from './components/ui/textarea';
import { Card, CardContent } from './components/ui/card';

import { LanguageSelector } from './components/LanguageSelector';
import { CodeBlock } from './components/CodeBlock';
import { generateCode, modifyCode } from './services/geminiService';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { CustomCursor } from './components/CustomCursor';
import { Toast } from './components/Toast';
import { ThemeSwatch } from './components/ThemeSwatch';

export interface CodeVersion {
  id: number;
  code: string;
}

export interface GeneratedBlock {
  id: number;
  versions: CodeVersion[];
  currentVersionIndex: number;
  language: string;
  prompt: string;
  modificationPrompts: string[];
}

const App = () => {
  const [prompt, setPrompt] = useState<string>('');
  const [language, setLanguage] = useState<string>('javascript');
  const [generatedBlocks, setGeneratedBlocks] = useState<GeneratedBlock[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [toast, setToast] = useState<{ message: string; show: boolean }>({ message: '', show: false });
  const [modifyingBlockId, setModifyingBlockId] = useState<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
    (document.getElementById('hljs-theme-dark') as HTMLLinkElement).disabled = theme === 'light';
    (document.getElementById('hljs-theme-light') as HTMLLinkElement).disabled = theme === 'dark';
  }, [theme]);

  const showToast = (message: string) => {
    setToast({ message, show: true });
    setTimeout(() => {
      setToast({ message: '', show: false });
    }, 2000);
  };
  
  const handleGenerateCode = useCallback(async () => {
    if (!prompt) {
      setError('Please enter a description for the code you want to generate.');
      return;
    }
    setIsLoading(true);
    setError(null);

    try {
      const code = await generateCode(prompt, language);
      const newBlock: GeneratedBlock = {
        id: Date.now(),
        versions: [{ id: Date.now(), code }],
        currentVersionIndex: 0,
        language,
        prompt,
        modificationPrompts: [],
      };
      setGeneratedBlocks(prev => [newBlock, ...prev]);
      setPrompt('');
    } catch (err) {
      setError('An error occurred while generating code. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [prompt, language]);

  const handleAiModifyCode = useCallback(async (blockId: number, modificationPrompt: string) => {
    const blockIndex = generatedBlocks.findIndex(b => b.id === blockId);
    if (blockIndex === -1) return;

    setModifyingBlockId(blockId);
    setError(null);
    
    const block = generatedBlocks[blockIndex];
    const currentCode = block.versions[block.currentVersionIndex].code;

    try {
      const modified = await modifyCode(currentCode, block.language, modificationPrompt);
      setGeneratedBlocks(prev => {
        const newBlocks = [...prev];
        const targetBlock = newBlocks[blockIndex];
        const newVersion: CodeVersion = { id: Date.now(), code: modified };
        targetBlock.versions.push(newVersion);
        targetBlock.currentVersionIndex = targetBlock.versions.length - 1;
        targetBlock.modificationPrompts.push(modificationPrompt);
        return newBlocks;
      });
      showToast('AI successfully modified the code!');
    } catch (err) {
      setError(`An error occurred while modifying code for block ${blockId}. Please try again.`);
      console.error(err);
    } finally {
      setModifyingBlockId(null);
    }
  }, [generatedBlocks]);

  const handleUserCodeEdit = useCallback((blockId: number, newCode: string) => {
    setGeneratedBlocks(prev => {
      const blockIndex = prev.findIndex(b => b.id === blockId);
      if (blockIndex === -1) return prev;
      
      const newBlocks = [...prev];
      const targetBlock = newBlocks[blockIndex];
      const latestVersionCode = targetBlock.versions[targetBlock.versions.length - 1].code;

      // Only add a new version if the code has actually changed.
      if (latestVersionCode !== newCode) {
        const newVersion: CodeVersion = { id: Date.now(), code: newCode };
        targetBlock.versions.push(newVersion);
        targetBlock.currentVersionIndex = targetBlock.versions.length - 1;
        showToast('Changes saved!');
      }
      
      return newBlocks;
    });
  }, []);

  const handleChangeVersion = useCallback((blockId: number, direction: 'next' | 'prev') => {
    setGeneratedBlocks(prev => {
      const blockIndex = prev.findIndex(b => b.id === blockId);
      if (blockIndex === -1) return prev;

      const newBlocks = [...prev];
      const targetBlock = newBlocks[blockIndex];
      const newIndex = direction === 'next' 
        ? Math.min(targetBlock.currentVersionIndex + 1, targetBlock.versions.length - 1)
        : Math.max(targetBlock.currentVersionIndex - 1, 0);
      
      targetBlock.currentVersionIndex = newIndex;
      return newBlocks;
    });
  }, []);


  return (
    <div className="custom-cursor-area selection:bg-primary/30">
      <CustomCursor />
      <ThemeSwitcher theme={theme} setTheme={setTheme} />
      <ThemeSwatch />
      <Toast message={toast.message} show={toast.show} />

      <div className="relative min-h-screen flex flex-col font-sans">
        <main className="flex-grow pt-24 pb-48 px-4">
          <AnimatePresence>
            {generatedBlocks.length === 0 && !isLoading && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="w-full max-w-2xl mx-auto text-center"
              >
                <div className="inline-block bg-gradient-to-r from-primary to-primary/70 p-3 rounded-full mb-4">
                  <Terminal className="h-10 w-10 text-primary-foreground"/>
                </div>
                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight font-garamond text-transparent bg-clip-text bg-gradient-to-r from-primary to-foreground">
                  AI Code Generator
                </h1>
                <p className="mt-2 text-lg text-muted-foreground">
                  Describe the code you need, and let Gemini bring it to life. Start below!
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="w-full max-w-3xl mx-auto space-y-8">
            <AnimatePresence>
              {generatedBlocks.map((block) => (
                <motion.div
                  key={block.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.5, type: 'spring' }}
                >
                  <Card className="bg-card">
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground mb-3 italic">
                        Initial request: "{block.prompt}"
                      </p>
                      <CodeBlock
                        block={block}
                        onCopy={() => showToast('Copied to clipboard!')}
                        onAiModify={handleAiModifyCode}
                        onUserEdit={handleUserCodeEdit}
                        onChangeVersion={handleChangeVersion}
                        isModifying={modifyingBlockId === block.id}
                      />
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </main>
        
        <footer className="fixed bottom-0 left-0 right-0 p-4 bg-transparent">
          <motion.div
            layout
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
            className="w-full max-w-2xl mx-auto"
          >
            <Card className="bg-card/60 backdrop-blur-2xl border-border/50 shadow-2xl shadow-primary/10">
              <CardContent className="p-4 space-y-4">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., a React hook to fetch data with loading and error states"
                  className="h-24 bg-transparent border-border/50"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                      handleGenerateCode();
                    }
                  }}
                  data-cursor-text
                />
                <div className="flex flex-col sm:flex-row gap-4">
                  <LanguageSelector language={language} onLanguageChange={setLanguage} />
                  <Button onClick={handleGenerateCode} disabled={isLoading} size="lg" className="w-full sm:w-auto" data-cursor-pointer>
                    {isLoading ? (
                      <>
                        <Loader className="mr-2 h-5 w-5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-2 h-5 w-5" />
                        Generate Code
                      </>
                    )}
                  </Button>
                </div>
                {error && (
                  <p className="text-center text-sm text-red-400 mt-2">{error}</p>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </footer>
      </div>
    </div>
  );
};

export default App;