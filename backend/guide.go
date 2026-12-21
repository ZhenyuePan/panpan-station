package main

import (
	"context"
	"net/url"
	"regexp"
	"strings"
)

// Show excerpts of the actual text in local mode. Do not run Markdown from
// untrusted post titles and excerpts in the guide's own response.
var markdownEscaper = strings.NewReplacer("\\", "\\\\", "[", "\\[", "]", "\\]", "*", "\\*", "_", "\\_", "`", "\\`", "<", "&lt;", ">", "&gt;", "#", "\\#", "~", "\\~", "!", "\\!")
var markdownLink = regexp.MustCompile("!?\\[([^\\]]*)\\]\\([^)]*\\)")
var markdownHeading = regexp.MustCompile("^#{1,6} +(.+)$")

func previewMarkdown(body string, limit int) (string, []string) {
	var headings []string
	var excerpt strings.Builder
	var fence string
	for _, line := range strings.Split(body, "\n") {
		line = strings.TrimSpace(line)
		if fence != "" {
			if strings.HasPrefix(line, fence) {
				fence = ""
			}
			continue
		}
		if strings.HasPrefix(line, "```") || strings.HasPrefix(line, "~~~") {
			fence = line[:3]
			continue
		}
		line = markdownLink.ReplaceAllString(line, "$1")
		line = strings.ReplaceAll(strings.ReplaceAll(line, "`", ""), "**", "")
		if match := markdownHeading.FindStringSubmatch(line); match != nil {
			if len(headings) < 8 {
				headings = append(headings, truncateText(match[1], 80))
			}
			continue
		}
		if excerpt.Len() < limit*4 {
			excerpt.WriteString(strings.TrimLeft(line, ">*- "))
			excerpt.WriteByte(' ')
		}
	}
	text := strings.Join(strings.Fields(excerpt.String()), " ")
	if text == "" {
		text = strings.Join(headings, " · ")
	}
	return truncateText(text, limit), headings
}

func truncateText(s string, maxChars int) string {
	r := []rune(s)
	if len(r) <= maxChars {
		return s
	}
	return string(r[:maxChars]) + "…"
}

func guideLink(id, title string) string {
	return "[" + markdownEscaper.Replace(strings.Join(strings.Fields(title), " ")) + "](/?entry=" + url.QueryEscape(id) + ")"
}

func guideQuery(input string) string {
	for _, s := range []string{"请", "帮我", "搜一下", "搜索", "搜搜", "找找", "找一下", "推荐几篇", "关于"} {
		input = strings.TrimSpace(strings.TrimPrefix(input, s))
	}
	for _, s := range []string{"文章", "帖子", "讨论", "相关的", "有关的", "的", "相关"} {
		input = strings.TrimSpace(strings.TrimSuffix(input, s))
	}
	return input
}

func (s *server) guideAnswer(ctx context.Context, text, entryID string) (string, string) {
	text = strings.TrimSpace(text)
	contains := func(words ...string) bool {
		for _, word := range words {
			if strings.Contains(text, word) {
				return true
			}
		}
		return false
	}
	if entryID != "" && contains("摘要", "目录", "总结", "概括", "当前内容", "这篇") {
		e, err := s.store.get(entryID)
		if err != nil || e.Status != "published" {
			return "", "我只能帮你整理已经公开的文章和帖子。"
		}
		intro, headings := previewMarkdown(e.Body, 200)
		result := "**原文摘录** · " + guideLink(e.ID, e.Title) + "\n\n" + markdownEscaper.Replace(intro)
		if len(headings) > 0 {
			result += "\n\n**章节目录**\n"
			for _, h := range headings {
				result += "\n- " + markdownEscaper.Replace(h)
			}
		}
		return "", result
	}
	if contains("关于站长", "关于页面", "了解站长", "你是谁") || text == "关于" {
		return "about", "我是小潘，小站的看板娘。打开了关于页，来认识一下站长吧。"
	}
	if text == "" || text == "你好" || text == "小潘" {
		return "", "你好，我是小潘。输入关键词可以找文章和讨论，也可以让我带你去社区。"
	}
	q := guideQuery(text)
	if contains("值得读", "新文章", "最新文章", "推荐文章", "博客", "书架", "看看文章", "读文章", "逛逛") {
		q = ""
	}
	kind, target, lead := "article", "blog", "可以从这几篇文章开始读"
	if contains("社区", "论坛", "发帖") {
		q = ""
		kind, target, lead = "thread", "forum", "这是社区最近的讨论，登录后可以发帖和回复"
	} else if contains("帖子", "讨论") {
		kind, target, lead = "thread", "forum", "找到了这些讨论"
	}
	if len(q) > 200 {
		return "", "关键词有点长，试试只输入几个关键词。"
	}
	rows, err := s.store.summaries(ctx, kind, q, 0, 3)
	if err == nil && len(rows) == 0 && q != "" && kind == "article" {
		rows, err = s.store.summaries(ctx, "thread", q, 0, 3)
		target, lead = "forum", "社区里有这些相关讨论"
	}
	if err != nil {
		return "", "暂时无法查询站内内容，请稍后再试。"
	}
	if len(rows) == 0 {
		if q == "" {
			return target, "这里还没有公开内容。"
		}
		return "", "没有找到相关内容。换个更短的关键词，或者试试「KV Cache」。"
	}
	answer := lead + "\n"
	for _, e := range rows {
		answer += "\n- " + guideLink(e.ID, e.Title)
	}
	return target, answer
}

func (s *server) localGuide(ctx context.Context, text, entryID string, send func(string, any)) {
	target, answer := s.guideAnswer(ctx, text, entryID)
	if target != "" {
		send("action", action{Type: "navigate", Target: target})
	}
	send("answer", map[string]string{"text": answer})
	send("done", map[string]int{"tokens": 0})
}
