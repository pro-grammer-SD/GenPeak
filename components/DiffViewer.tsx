import React from 'react';
import * as Diff from 'diff';

interface DiffViewerProps {
  oldCode: string;
  newCode: string;
}

export const DiffViewer = ({ oldCode, newCode }: DiffViewerProps) => {
  const diff = Diff.diffChars(oldCode, newCode);

  return (
    <div className="bg-muted/50 p-3 rounded-md font-mono text-sm whitespace-pre-wrap border border-border">
      <h4 className="text-xs font-semibold text-muted-foreground mb-2">Code Differences</h4>
      <pre>
        <code>
          {diff.map((part, index) => {
            const color = part.added ? 'bg-green-500/20 text-green-300' :
                          part.removed ? 'bg-red-500/20 text-red-400 line-through' :
                          'text-muted-foreground';
            return (
              <span key={index} className={color}>
                {part.value}
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
};