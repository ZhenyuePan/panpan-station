package main

import (
	"strings"
	"testing"
)

func TestGuideArticleAndSearch(t *testing.T) {
	s := testServer(t)
	for _, c := range []struct{ input, id, target, expect string }{
		{"推荐几篇值得读的文章", "", "blog", "hello-world"},
		{"找找 KV Cache 相关的文章", "", "blog", "kv-cache-notes"},
		{"前缀复用", "", "blog", "kv-cache-notes"},
		{"去社区看看大家在聊什么", "", "forum", "welcome-lounge"},
		{"关于 3FS 的讨论", "", "forum", "source-reading"},
		{"总结一下当前内容", "kv-cache-notes", "", "Prefill 与 Decode"},
		{"看看这篇的摘要和目录", "kv-cache-notes", "", "原文摘录"},
		{"B3W5CX不存在", "", "", "没有找到"},
	} {
		target, answer := s.guideAnswer(t.Context(), c.input, c.id)
		if c.target != target || !strings.Contains(answer, c.expect) || strings.Contains(answer, "简化的概念示意") {
			t.Errorf("guide %q got %q %q", c.input, target, answer)
		}
	}
	draft := create(t, s, login(t, s), "article", "draft")
	for _, id := range []string{"unknown", draft.ID} {
		_, answer := s.guideAnswer(t.Context(), "总结一下", id)
		if strings.Contains(answer, "SECRET_DRAFT_MARKER") || !strings.Contains(answer, "已经公开") {
			t.Fatal("private excerpt", answer)
		}
	}
}
