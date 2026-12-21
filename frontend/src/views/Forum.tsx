import {
  Hash,
  Heart,
  MessageCircle,
  MessageSquarePlus,
  MessagesSquare,
  NotebookPen,
} from "lucide-react";
import Masthead from "@/components/Masthead";
import UserAvatar from "@/components/UserAvatar";
import {
  ListingState,
  ListingTools,
  Pagination,
  FilterSummary,
  useListing,
  type ListingProps,
} from "@/components/Listing";
import {
  entryUrl,
  formatDate,
  replyDate,
  summaryText,
  tagsOf,
} from "@/lib/entries";
import { follow } from "@/lib/routes";
import type { Summary } from "@/types";

function DiscussionLink({
  thread,
  onOpen,
}: {
  thread: Summary;
  onOpen: ListingProps["onOpen"];
}) {
  const recent = thread.recentReplies ?? [];
  const latest = recent[0];
  const label =
    thread.replyCount > 0 ? thread.replyCount + " 条回复" : "写下第一条回复";
  return (
    <a
      className="discussion-link"
      href={entryUrl(thread.id, "replies")}
      onClick={(e) => follow(e, () => onOpen(thread.id, "replies"))}
    >
      <span className="sr-only">{thread.title}，</span>
      {latest && (
        <>
          <span className="participants" aria-hidden="true">
            {recent.map((reply, index) => (
              <UserAvatar
                key={index}
                avatar={reply.authorAvatar}
                name={reply.author}
                size="xs"
              />
            ))}
          </span>
          <span className="last-reply">
            <strong>{latest.author}</strong>
            <span>回复于</span>
            <time
              dateTime={latest.created}
              title={new Date(latest.created).toLocaleString("zh-CN")}
            >
              {replyDate(latest.created)}
            </time>
          </span>
        </>
      )}
      <span className="reply-total">
        <MessageCircle size={15} />
        {label}
      </span>
      {recent.length > 1 && (
        <span className="sr-only">
          ，还有
          {recent
            .slice(1)
            .map((r) => r.author)
            .join("、")}
          参与了讨论
        </span>
      )}
    </a>
  );
}

export default function Forum(props: ListingProps) {
  const { catalog, filters, onFilter, onOpen, onCompose } = props;
  const list = useListing(props, "threads");
  const choose = (tag: string) =>
    onFilter({ tag: tag === filters.tag ? "" : tag });
  const categories = (
    <div className="rail-options" role="group" aria-label="按话题板块筛选">
      <button aria-pressed={!filters.tag} onClick={() => choose("")}>
        全部话题<span>{catalog.items.length}</span>
      </button>
      {list.tags.map(([tag, count]) => (
        <button
          key={tag}
          aria-pressed={tag === filters.tag}
          onClick={() => choose(tag)}
        >
          {tag}
          <span>{count}</span>
        </button>
      ))}
    </div>
  );
  return (
    <main className="publication discussion-board">
      <Masthead page="forum">
        <button type="button" className="mast-action" onClick={onCompose}>
          <MessageSquarePlus size={18} />
          发起讨论
        </button>
      </Masthead>
      <div className="station-wrap listing-grid">
        <aside className="listing-rail">
          <section className="surface side-panel">
            <h2>
              <Hash />
              话题板块
            </h2>
            {categories}
            {list.replies > 0 && (
              <p className="board-stats">
                <MessagesSquare size={16} />
                累计收到 {list.replies} 条回复
              </p>
            )}
          </section>
          <section className="surface side-panel board-tips">
            <h2>
              <NotebookPen />
              发帖提示
            </h2>
            <p>
              贴上代码和预期结果，更容易找到答案。正文支持 Markdown 和代码块。
            </p>
            <p>请友善交流。普通成员的帖子和回复会在发布前经过 AI 审核。</p>
          </section>
        </aside>
        <section className="listing-feed" aria-label="讨论列表">
          <div className="surface thread-list">
            <div className="list-toolbar">
              <ListingTools
                kind="threads"
                filters={filters}
                onFilter={onFilter}
              />
              <button
                className="mobile-compose"
                type="button"
                onClick={onCompose}
              >
                <MessageSquarePlus size={16} />
                发起讨论
              </button>
              <div className="mobile-topics">{categories}</div>
              <FilterSummary
                list={list}
                filters={filters}
                onFilter={onFilter}
              />
            </div>
            <ListingState {...list} empty={!list.total} forum>
              <button className="station-button" onClick={onCompose}>
                发起讨论
              </button>
            </ListingState>
            {!list.loading &&
              list.items.map((thread) => (
                <article key={thread.id} className="thread">
                  <UserAvatar
                    name={thread.author}
                    avatar={thread.authorAvatar}
                    size="md"
                  />
                  <div className="thread-copy">
                    <h2>
                      <a
                        href={entryUrl(thread.id)}
                        className="cover-link"
                        onClick={(e) => follow(e, () => onOpen(thread.id))}
                      >
                        {thread.title}
                      </a>
                    </h2>
                    <p>{summaryText(thread)}</p>
                    <div className="entry-meta">
                      <strong>{thread.author}</strong>
                      <time dateTime={thread.created}>
                        {formatDate(thread.created)}
                      </time>
                      {thread.likes > 0 && (
                        <span aria-label={thread.likes + " 次喜欢"}>
                          <Heart />
                          {thread.likes}
                        </span>
                      )}
                      {thread.tags && (
                        <div className="entry-tags">
                          {tagsOf(thread.tags)
                            .slice(0, 2)
                            .map((tag) => (
                              <button
                                key={tag}
                                aria-pressed={filters.tag === tag}
                                onClick={() => choose(tag)}
                              >
                                <span>#</span>
                                {tag}
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                    <DiscussionLink thread={thread} onOpen={onOpen} />
                  </div>
                </article>
              ))}
          </div>
          <Pagination page={list.page} pages={list.pages} onFilter={onFilter} />
        </section>
      </div>
    </main>
  );
}
