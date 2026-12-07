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
            e.preventDefault();
            onEntry(new URL(href, location.origin).searchParams.get("entry")!);
          }
        }}
      >
        {children}
      </a>
    ),
    img: ({ src, alt }) => (
      <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" />
    ),
  };
}

export default function Markdown({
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
