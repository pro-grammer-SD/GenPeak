import React, { useEffect, useRef, useState, useContext, useCallback } from 'react';
// FIX: Import Sparkles icon from lucide-react
import { Clipboard, Check, Play, Loader, Terminal, PenLine, Save, GitCompareArrows, ChevronLeft, ChevronRight, CornerDownLeft, X, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LANGUAGES } from '../constants';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { PyodideContext } from '../contexts/PyodideContext';
import type { GeneratedBlock } from '../App';
import { DiffViewer } from './DiffViewer';

declare const hljs: any;

interface CodeBlockProps {
  block: GeneratedBlock;
  onCopy: () => void;
  onAiModify: (blockId: number, modificationPrompt: string) => Promise<void>;
  onUserEdit: (blockId: number, newCode: string) => void;
  onChangeVersion: (blockId: number, direction: 'next' | 'prev') => void;
  isModifying: boolean;
}

const PythonObjectInspector = ({ code }: { code: string }) => {
  const [objects, setObjects] = useState<{ type: string, name: string, params: string }[]>([]);

  useEffect(() => {
    const functionRegex = /def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\):/g;
    const classRegex = /class\s+([a-zA-Z_]\w*)\s*(?:\((.*?)\))?:/g;
    
    const foundObjects: { type: string, name: string, params: string }[] = [];
    let match;

    while ((match = functionRegex.exec(code)) !== null) {
      foundObjects.push({ type: 'Function', name: match[1], params: match[2] });
    }
    while ((match = classRegex.exec(code)) !== null) {
      foundObjects.push({ type: 'Class', name: match[1], params: match[2] || '' });
    }
    setObjects(foundObjects);
  }, [code]);

  if (objects.length === 0) return null;

  return (
    <div className="bg-muted/50 p-3 rounded-md border border-border mt-2">
      <h4 className="text-xs font-semibold text-muted-foreground mb-2">Python Objects Inspector</h4>
      <ul className="space-y-1">
        {objects.map((obj, i) => (
          <li key={i} className="text-xs font-mono flex items-center gap-2">
            <span className={`font-bold ${obj.type === 'Class' ? 'text-purple-400' : 'text-blue-400'}`}>{obj.type}</span>
            <span className="text-foreground">{obj.name}(<span className="text-amber-400">{obj.params}</span>)</span>
          </li>
        ))}
      </ul>
    </div>
  );
};


export const CodeBlock = ({ block, onCopy, onAiModify, onUserEdit, onChangeVersion, isModifying }: CodeBlockProps) => {
  const { id, versions, currentVersionIndex, language } = block;
  const currentVersion = versions[currentVersionIndex];
  const code = currentVersion.code;
  
  const codeRef = useRef<HTMLElement>(null);
  const [isCopied, setIsCopied] = useState(false);
  const { isPyodideReady, runPython } = useContext(PyodideContext);

  const [isRunning, setIsRunning] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  
  const [isEditing, setIsEditing] = useState(false);
  const [editableCode, setEditableCode] = useState(code);
  const [showModificationPrompt, setShowModificationPrompt] = useState(false);
  const [modificationPrompt, setModificationPrompt] = useState('');
  const [showDiff, setShowDiff] = useState(false);

  const autoSaveTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setEditableCode(code);
    setOutput('');
    setError('');
    if (codeRef.current) {
       if (typeof hljs !== 'undefined') {
        hljs.highlightElement(codeRef.current);
      }
    }
  }, [code, language]);

  const handleCopy = () => {
    if (code) {
      navigator.clipboard.writeText(code);
      onCopy();
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };
  
  const handleRunCode = async () => {
    setIsRunning(true);
    setOutput('');
    setError('');
    const handleStreamOutput = (chunk: string, type: 'stdout' | 'stderr') => {
      if (type === 'stdout') setOutput((prev) => prev + chunk);
      else setError((prev) => prev + chunk);
    };
    await runPython(code, handleStreamOutput);
    setIsRunning(false);
  };
  
  const handleModificationSubmit = async () => {
    if (!modificationPrompt) return;
    await onAiModify(id, modificationPrompt);
    setModificationPrompt('');
    setShowModificationPrompt(false);
  };

  const handleEditableCodeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setEditableCode(e.target.value);
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }
    autoSaveTimeoutRef.current = window.setTimeout(() => {
      onUserEdit(id, e.target.value);
    }, 1000);
  };
  
  const handleToggleEdit = () => {
    if (isEditing) {
      // If there's an active timeout, save immediately before exiting.
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
        onUserEdit(id, editableCode);
      }
    }
    setIsEditing(!isEditing);
  }

  const languageLabel = LANGUAGES.find(l => l.value === language)?.label || language;
  const canGoPrev = currentVersionIndex > 0;
  const canGoNext = currentVersionIndex < versions.length - 1;

  return (
    <div className="bg-secondary rounded-xl border border-border shadow-md overflow-hidden">
      <div className="flex justify-between items-center px-4 py-2 bg-muted border-b border-border">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-muted-foreground font-mono">{languageLabel}</span>
          {versions.length > 1 && (
            <div className="flex items-center gap-1 text-xs font-mono bg-background/50 px-2 py-1 rounded-md">
              <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => onChangeVersion(id, 'prev')} disabled={!canGoPrev}><ChevronLeft className="h-4 w-4" /></Button>
              <span>{currentVersionIndex + 1}/{versions.length}</span>
              <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => onChangeVersion(id, 'next')} disabled={!canGoNext}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          )}
        </div>
        <div className="flex items-center">
            <Button onClick={() => setShowModificationPrompt(!showModificationPrompt)} variant="ghost" size="sm" title="Modify with AI"><CornerDownLeft className="h-4 w-4"/></Button>
            <Button onClick={handleToggleEdit} variant="ghost" size="sm" title={isEditing ? 'Save and Exit Edit' : 'Edit Code'}>{isEditing ? <Save className="h-4 w-4 text-green-500"/> : <PenLine className="h-4 w-4"/>}</Button>
            {canGoPrev && <Button onClick={() => setShowDiff(!showDiff)} variant="ghost" size="sm" title="View Changes"><GitCompareArrows className="h-4 w-4" /></Button>}
            {language === 'python' && (
              <Button onClick={handleRunCode} variant="ghost" size="sm" disabled={!isPyodideReady || isRunning} data-cursor-pointer title={isPyodideReady ? "Run Code" : "Python runtime is loading..."}>
                {isRunning ? <Loader className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              </Button>
            )}
            <Button onClick={handleCopy} variant="ghost" size="sm" data-cursor-pointer>
                {isCopied ? <Check className="h-4 w-4 text-green-500" /> : <Clipboard className="h-4 w-4" />}
            </Button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {showModificationPrompt && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="px-4 pb-4 border-b border-border overflow-hidden">
            <Textarea 
              placeholder={`Ask AI to modify this ${languageLabel} code... (e.g., "add error handling")`}
              value={modificationPrompt}
              onChange={(e) => setModificationPrompt(e.target.value)}
              className="bg-background/50 font-mono text-sm"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleModificationSubmit();
              }}
            />
            <div className="flex justify-end gap-2 mt-2">
              <Button variant="ghost" size="sm" onClick={() => setShowModificationPrompt(false)}>Cancel</Button>
              <Button size="sm" onClick={handleModificationSubmit} disabled={isModifying}>
                {isModifying ? <Loader className="h-4 w-4 animate-spin mr-2"/> : <Sparkles className="h-4 w-4 mr-2" />}
                Generate Modification
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {showDiff ? (
          <motion.div key="diff" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
             <div className="p-4 relative">
                <Button variant="ghost" size="sm" className="absolute top-2 right-2" onClick={() => setShowDiff(false)}><X className="h-4 w-4"/></Button>
                <DiffViewer oldCode={canGoPrev ? versions[currentVersionIndex - 1].code : ''} newCode={code} />
             </div>
          </motion.div>
        ) : isEditing ? (
          <motion.div key="edit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="p-4 flex gap-4">
            <Textarea
              value={editableCode}
              onChange={handleEditableCodeChange}
              className="font-mono text-sm flex-1 h-64 bg-background/50 resize-y"
              data-cursor-text
            />
            {language === 'python' && <div className="w-1/3"><PythonObjectInspector code={editableCode} /></div> }
          </motion.div>
        ) : (
          <motion.div key="view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <pre className="p-0 m-0"><code ref={codeRef} className={`language-${language} block p-4 text-sm overflow-x-auto`}>{code}</code></pre>
          </motion.div>
        )}
      </AnimatePresence>
      
      {(output || error) && (
        <div className="border-t border-border p-4 font-mono text-sm">
            <div className="flex items-center gap-2 text-muted-foreground mb-2"><Terminal className="h-4 w-4" /><span>Output</span></div>
            <pre className="bg-muted p-3 rounded-md whitespace-pre-wrap">
                {output && <code className="text-foreground">{output}</code>}
                {error && <code className="text-red-400">{error}</code>}
            </pre>
        </div>
      )}
    </div>
  );
};