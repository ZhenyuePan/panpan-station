import type { ReactNode } from "react";

const banners = {
  blog: {
    art: "rainy",
    label: "Journal",
    title: "技术手记",
    subtitle: "读源码，做实验，把遇到的问题和答案写下来。",
  },
  forum: {
    art: "community",
    label: "Community",
    title: "小站社区",
    subtitle: "聊聊最近在读的源码、踩过的坑，或是今天的新发现。",
  },
  about: {
    art: "project-4",
    label: "About",
    title: "关于潘潘",
    subtitle: "写代码，读开源项目，也记录生活。",
  },
};
export default function Masthead({
  page,
  children,
}: {
  page: keyof typeof banners;
  children?: ReactNode;
}) {
  const { art, label, title, subtitle } = banners[page];
  return (
    <header className={"masthead masthead-" + page}>
      <img src={"/art/" + art + ".webp"} fetchPriority="high" alt="" />
      <div className="station-wrap mast-inner">
        <div>
          <p className="station-eyebrow">{label}</p>
          <h1>
            {title}
            <b>.</b>
          </h1>
          <p className="mast-desc">
            {page === "blog" ? (
              <>
                <span className="mast-long">{subtitle}</span>
                <span className="mast-short">
                  读源码，做实验。
                  <br />
                  记下疑问，也记下答案。
                </span>
              </>
            ) : (
              subtitle
            )}
          </p>
        </div>
        {children}
      </div>
    </header>
  );
}
