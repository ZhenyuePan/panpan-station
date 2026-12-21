import {
  isValidElement,
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, WrapText } from "lucide-react";
import { createMarkdownComponents } from "./Markdown";

export type HeadingItem = { id: string; text: string; level: number };

function CodeBlock({ children }: { children?: ReactNode }) {
  const pre = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState<"idle" | "ok" | "manual">("idle");
  const [wrap, setWrap] = useState(false);
  const language = isValidElement<{ className?: string }>(children)
    ? children.props.className?.match(/language-([a-zA-Z0-9_+-]+)/)?.[1]
    : "";
  useEffect(() => {
    if (copied === "idle") return;
    const timer = setTimeout(() => setCopied("idle"), 2300);
    return () => clearTimeout(timer);
  }, [copied]);
  async function copy() {
    const node = pre.current;
    if (!node) return;
    try {
      await navigator.clipboard.writeText(node.textContent || "");
      setCopied("ok");
    } catch {
      const range = document.createRange();
      range.selectNodeContents(node);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      setCopied("manual");
    }
  }
  return (
    <div className="article-code-block">
      <div className="code-toolbar">
        <span>{language || "code"}</span>
        <button
          type="button"
          aria-pressed={wrap}
          onClick={() => setWrap(!wrap)}
          aria-label="自动换行"
          title="自动换行"
        >
          <WrapText size={15} />
        </button>
        <button type="button" onClick={copy} aria-label="复制代码">
          {copied === "ok" ? <Check size={15} /> : <Copy size={15} />}
          <span role="status">
            {copied === "ok"
              ? "已复制"
              : copied === "manual"
                ? "请手动复制"
                : "复制"}
          </span>
        </button>
      </div>
      <pre ref={pre} data-wrap={wrap} tabIndex={0}>
        {children}
      </pre>
    </div>
  );
}

// Plain text is immediately readable. Only documents with fenced code need
// the syntax grammars.
type Highlighter = (typeof import("rehype-highlight"))["default"];
let highlighter: Highlighter | undefined;
function ArticleMarkdown({
  text,
  onEntry,
  onHeadings,
}: {
  text: string;
  onEntry: (id: string) => void;
  onHeadings?: (items: HeadingItem[]) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [highlight, setHighlight] = useState(() => highlighter);
  const hasCode = /(?:```|~~~)\s*[\w+-]+/.test(text);
  useEffect(() => {
    if (!hasCode || highlight) return;
    let current = true;
    void import("rehype-highlight")
      .then((plugin) => {
        highlighter = plugin.default;
        if (current) setHighlight(() => plugin.default);
      })
      .catch(() => {
        /* Keep plain code available when offline. */
      });
    return () => {
      current = false;
    };
  }, [hasCode, highlight]);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node || !onHeadings) return;
    const items: HeadingItem[] = [];
    node.querySelectorAll<HTMLElement>("h1,h2,h3").forEach((heading, i) => {
      const label = heading.textContent?.trim();
      if (!label) return;
      const id = "article-h-" + i;
      heading.id = id;
      items.push({ id, text: label, level: Number(heading.tagName[1]) });
    });
    onHeadings(items);
  }, [text, onHeadings]);

  const components = useMemo<Components>(
    () => ({
      ...createMarkdownComponents(onEntry),
      pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
    }),
    [onEntry],
  );
  return (
    <div ref={wrapRef} className="blog-content blog-article">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={
          highlight && hasCode
            ? [[highlight, { detect: false, ignoreMissing: true }]]
            : []
        }
        components={components}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
export default memo(ArticleMarkdown);
