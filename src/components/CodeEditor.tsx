import React from 'react';
import Editor from '@monaco-editor/react';

interface CodeEditorProps {
  language: string;
  theme: string;
  content: string;
  onChange: (value: string) => void;
  onMount?: (editor: any, monaco: any) => void;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  language,
  theme,
  content,
  onChange,
  onMount
}) => {
  // Normalize language for Monaco
  const getMonacoLanguage = (lang: string) => {
    const l = lang.toLowerCase();
    if (l === 'python' || l === 'javascript' || l === 'typescript' || l === 'html' || l === 'css' || l === 'json' || l === 'markdown' || l === 'rust' || l === 'go') {
      return l;
    }
    // Add default fallbacks for common languages
    if (l === 'ts' || l === 'tsx') return 'typescript';
    if (l === 'js' || l === 'jsx') return 'javascript';
    if (l === 'py') return 'python';
    if (l === 'md') return 'markdown';
    if (l === 'yml' || l === 'yaml') return 'yaml';
    return 'plaintext';
  };

  return (
    <Editor
      height="100%"
      language={getMonacoLanguage(language)}
      theme={theme === 'dark' ? 'vs-dark' : 'light'}
      value={content}
      onChange={(value) => onChange(value || '')}
      onMount={onMount}
      options={{
        fontSize: 14,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        automaticLayout: true,
        fontFamily: 'JetBrains Mono',
      }}
    />
  );
};
