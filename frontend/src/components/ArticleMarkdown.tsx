import {
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy } from "lucide-react";
import { createMarkdownComponents } from "./Markdown";
import "highlight.js/styles/github.css";

export type HeadingItem = {
  id: string;
  text: string;
  level: number;
};

function CodeBlock({ children }: { children?: ReactNode }) {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  const lang = useMemo(() => {
    if (!isValidElement<{ className?: string }>(children)) return "";
    const cls = children.props.className || "";
    const match = cls.match(/language-([a-zA-Z0-9_+-]+)/);
    return match ? match[1] : "";
  }, [children]);

  const copy = async () => {
    const raw = preRef.current?.innerText ?? "";
    if (!raw) return;
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore clipboard denial */
    }
  };

  return (
    <div className="article-code-block my-6 max-w-full overflow-hidden rounded-lg border border-gray-200/90 bg-[#f8fafc]">
      <div className="flex items-center justify-between border-b border-gray-200/80 bg-[#f1f5f9] px-3.5 py-1.5 text-[11px] font-medium text-gray-500">
        <span className="font-mono uppercase tracking-wider">
          {lang || "code"}
        </span>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-gray-500 transition-colors hover:bg-white hover:text-[#0052d9]"
          aria-label="复制代码"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-600" />
              <span className="text-emerald-600">已复制</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>复制</span>
            </>
          )}
        </button>
      </div>
      <pre
        ref={preRef}
        className="!m-0 !rounded-none !border-0 !bg-transparent"
      >
        {children}
      </pre>
    </div>
  );
}

export default function ArticleMarkdown({
  text,
  onEntry,
  onHeadings,
}: {
  text: string;
  onEntry: (id: string) => void;
  onHeadings?: (items: HeadingItem[]) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node || !onHeadings) return;
    const els = Array.from(node.querySelectorAll<HTMLElement>("h1, h2, h3"));
    const items: HeadingItem[] = [];
    els.forEach((el, i) => {
      const label = (el.textContent || "").trim();
      if (!label) return;
      const id = `article-h-${i}`;
      el.id = id;
      items.push({ id, text: label, level: Number(el.tagName[1]) });
    });
    onHeadings(items);
  }, [text, onHeadings]);

  const components = useMemo<Components>(
    () => ({
      ...createMarkdownComponents(onEntry),
      pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
      table: ({ children }) => (
        <div className="my-6 max-w-full overflow-x-auto">
          <table>{children}</table>
        </div>
      ),
    }),
    [onEntry],
  );

  return (
    <div ref={wrapRef} className="blog-content blog-article min-w-0">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[
          [rehypeHighlight, { detect: false, ignoreMissing: true }],
        ]}
        components={components}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
