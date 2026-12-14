import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "../utils/cn";

export interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
  maxHeightClass?: string;
  className?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language = "text",
  title,
  maxHeightClass = "max-h-72",
  className,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className={cn(
        "rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] overflow-hidden",
        className
      )}
    >
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--border)] text-[12px] text-[var(--text-2)]">
        <span className="font-mono font-medium">{title || language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] text-[var(--text-2)] hover:bg-[var(--border)] hover:text-[var(--text)] cursor-pointer"
        >
          {copied ? (
            <Check className="w-3 h-3 text-[var(--success)]" strokeWidth={1.75} />
          ) : (
            <Copy className="w-3 h-3" strokeWidth={1.75} />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre
        className={cn(
          "m-0 p-3 text-[12px] font-mono overflow-auto whitespace-pre-wrap break-words text-[var(--text)]",
          maxHeightClass
        )}
      >
        {code}
      </pre>
    </div>
  );
};

export interface JsonViewerProps {
  data: unknown;
  title?: string;
  maxHeightClass?: string;
  className?: string;
}

export const JsonViewer: React.FC<JsonViewerProps> = ({
  data,
  title = "JSON Payload",
  maxHeightClass = "max-h-80",
  className,
}) => {
  const formatted = typeof data === "string" ? data : JSON.stringify(data, null, 2);
  return (
    <CodeBlock
      code={formatted}
      language="json"
      title={title}
      maxHeightClass={maxHeightClass}
      className={className}
    />
  );
};
