package main

import (
	"encoding/json"
	"net/http"
	"net/url"
	"strings"
	"testing"
)

func TestThreadSummaryParticipants(t *testing.T) {
	s := testServer(t)
	_, err := s.store.db.Exec(`
		INSERT INTO users(id,name,avatar) VALUES
		('person-1','甲','/avatars/1.jpg'),('person-2','乙',''),('person-3','丙',''),('person-4','丁','');
		INSERT INTO replies VALUES
		('r1','welcome-lounge','person-1','reply-body-only','2026-03-20T08:00:00Z'),
		('r2','welcome-lounge','person-2','reply-body-only','2026-03-20T09:00:00Z'),
		('r3','welcome-lounge','person-3','reply-body-only','2026-03-20T10:00:00Z'),
		('r4','welcome-lounge','person-4','reply-body-only','2026-03-20T10:00:00Z'),
		('r5','welcome-lounge','person-1','reply-body-only','2026-03-20T11:00:00Z'),
		('r6','welcome-lounge','person-1','reply-body-only','2026-03-20T12:00:00Z'),
		('r7','hello-world','person-1','reply-body-only','2026-03-20T12:00:00Z');`)
	if err != nil {
		t.Fatal(err)
	}
	for _, path := range []string{"/api/threads?view=summary", "/api/threads?view=summary&q=" + url.QueryEscape("打个招呼")} {
		w := request(s, "GET", path, "", nil)
		status(t, w, http.StatusOK)
		var rows []entrySummary
		if err := json.Unmarshal(w.Body.Bytes(), &rows); err != nil || len(rows) == 0 {
			t.Fatalf("summary: %v, %s", err, w.Body.String())
		}
		got := rows[0].RecentReplies
		if rows[0].ReplyCount != 6 || len(got) != 3 || got[0].Author != "甲" ||
			got[0].Created != "2026-03-20T12:00:00Z" || got[0].AuthorAvatar != "/avatars/1.jpg" ||
			got[1].Author != "丁" || got[2].Author != "丙" {
			t.Fatalf("expected latest three distinct authors, got %+v", rows[0])
		}
		if strings.Contains(w.Body.String(), "reply-body-only") || strings.Contains(w.Body.String(), "person-") || strings.Count(w.Body.String(), "recentReplies") != 1 {
			t.Fatal("extra participant data in summary", w.Body.String())
		}
	}
	w := request(s, "GET", "/api/articles?view=summary", "", nil)
	status(t, w, http.StatusOK)
	if strings.Contains(w.Body.String(), "recentReplies") {
		t.Fatal("article cards do not need reply profiles")
	}
}

func TestSummarySearchAndDetail(t *testing.T) {
	s := testServer(t)
	body := strings.Repeat("一段正文 ", 400) + "\n\tMiX_ed%中文"
	if _, err := s.store.db.Exec("UPDATE entries SET body=? WHERE id='kv-cache-notes'", body); err != nil {
		t.Fatal(err)
	}
	create(t, s, login(t, s), "article", "draft")
	list := func(path string) []entrySummary {
		t.Helper()
		w := request(s, http.MethodGet, path, "", nil)
		status(t, w, http.StatusOK)
		if strings.Contains(w.Body.String(), `"body":`) || strings.Contains(w.Body.String(), "SECRET_DRAFT_MARKER") {
			t.Fatal("full body or draft in summary")
		}
		var rows []entrySummary
		if err := json.Unmarshal(w.Body.Bytes(), &rows); err != nil {
			t.Fatal(err)
		}
		return rows
	}
	path := "/api/articles?view=summary"
	all := list(path)
	if len(all) != 3 || len([]rune(all[1].Preview)) != 360 || all[1].Characters != 1609 {
		t.Fatalf("unexpected summaries: %+v", all)
	}
	if page := list(path + "&offset=1"); len(page) != 2 || page[0].ID != all[1].ID {
		t.Fatal("offset did not advance")
	}
	status(t, request(s, "GET", path+"&offset=-1", "", nil), 400)
	for _, term := range []string{"mix_ED%中文", "%", "_", "AI Infra", "一次推理"} {
		r := list(path + "&q=" + url.QueryEscape(term))
		if len(r) != 1 || r[0].ID != "kv-cache-notes" {
			t.Fatalf("search %q: %+v", term, r)
		}
		if strings.Contains(term, "%") && !strings.Contains(r[0].Preview, "MiX_ed%中文") {
			t.Fatal("missing text near match")
		}
	}
	if got := list("/api/threads?view=summary&q=MiX_ed"); len(got) != 0 {
		t.Fatal("search mixed types")
	}
	for _, path := range []string{"/api/articles", "/api/entries/kv-cache-notes"} {
		w := request(s, "GET", path, "", nil)
		status(t, w, 200)
		if !strings.Contains(w.Body.String(), strings.Repeat("一段正文 ", 400)) {
			t.Fatal("full responses must still work")
		}
	}
}
