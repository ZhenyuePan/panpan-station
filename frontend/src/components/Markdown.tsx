import { memo } from "react";
import { follow } from "@/lib/routes";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

export function createMarkdownComponents(
  onEntry: (id: string) => void,
): Components {
  return {
    a: ({ href, children }) => (
      <a
        href={href}
        target={href?.startsWith("http") ? "_blank" : undefined}
        rel="noopener noreferrer"
        onClick={(e) => {
          if (href?.startsWith("/?entry=")) {
            const id = new URL(href, location.origin).searchParams.get("entry");
            if (id) follow(e, () => onEntry(id));
          }
        }}
      >
        {children}
      </a>
    ),
    table: ({ children }) => (
      <div className="markdown-table">
        <table>{children}</table>
      </div>
    ),
    img: ({ src, alt }) => (
      <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" />
    ),
  };
}

function Markdown({
  text,
  onEntry,
  className,
}: {
  text: string;
  onEntry: (id: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("blog-content", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={createMarkdownComponents(onEntry)}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

export default memo(Markdown);
