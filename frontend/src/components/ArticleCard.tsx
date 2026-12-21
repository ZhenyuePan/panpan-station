import { Heart, MessageCircle } from "lucide-react";
import ArticleCover from "./ArticleCover";
import {
  articleIntro,
  entryUrl,
  formatDate,
  readingMinutes,
  summaryText,
  tagsOf,
} from "@/lib/entries";
import { follow } from "@/lib/routes";
import type { Summary } from "@/types";

export default function ArticleCard({
  entry,
  onOpen,
  onTag,
  tag = "",
  priority = false,
  original,
}: {
  entry: Summary;
  onOpen: (id: string) => void;
  onTag: (tag: string) => void;
  tag?: string;
  priority?: boolean;
  // In search results the preview begins near the match. Keep the cover
  // from the original lead, but use the fresh search result for the text.
  original?: Summary;
}) {
  const tags = tagsOf(entry.tags).slice(0, 3);
  return (
    <article className="note-card surface">
      <div className="note-copy">
        <h2>
          <a
            className="cover-link"
            href={entryUrl(entry.id)}
            onClick={(e) => follow(e, () => onOpen(entry.id))}
          >
            {entry.title
              .split(/(?<=[，。！？：])|(?<=\. )/u)
              .map((part, index) => (
                <span key={index}>{part}</span>
              ))}
          </a>
        </h2>
        <p>{original ? summaryText(entry) : articleIntro(entry)}</p>
        <div className="note-meta">
          <div className="entry-meta note-date">
            <time dateTime={entry.created}>{formatDate(entry.created)}</time>
            <span>{readingMinutes(entry.characters)} 分钟阅读</span>
          </div>
          <div className="note-bottom">
            {tags.length > 0 && (
              <div className="entry-tags">
                {tags.map((t) => (
                  <button
                    type="button"
                    key={t}
                    aria-pressed={t === tag}
                    onClick={() => onTag(t === tag ? "" : t)}
                  >
                    <span>#</span>
                    {t}
                  </button>
                ))}
              </div>
            )}
            {(entry.likes > 0 || entry.replyCount > 0) && (
              <div className="entry-meta note-counts">
                {entry.likes > 0 && (
                  <span aria-label={entry.likes + " 次喜欢"}>
                    <Heart />
                    {entry.likes}
                  </span>
                )}
                {entry.replyCount > 0 && (
                  <span aria-label={entry.replyCount + " 条回复"}>
                    <MessageCircle />
                    {entry.replyCount}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <ArticleCover entry={original ?? entry} priority={priority} />
    </article>
  );
}
