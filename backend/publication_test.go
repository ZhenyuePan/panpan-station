package main

import (
	"encoding/xml"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestPublicPreviewAndRSS(t *testing.T) {
	s := testServer(t)
	s.cfg.Static = t.TempDir()
	shell := "<html><head><!-- station:metadata --><title>fallback</title><!-- /station:metadata --></head><body>app</body></html>"
	if err := os.WriteFile(filepath.Join(s.cfg.Static, "index.html"), []byte(shell), 0644); err != nil {
		t.Fatal(err)
	}
	if err := os.Mkdir(filepath.Join(s.cfg.Static, "live2d"), 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(s.cfg.Static, "live2d", "file.json"), []byte("{}"), 0644); err != nil {
		t.Fatal(err)
	}
	w := request(s, "GET", "/live2d/file.json", "", nil)
	if !strings.Contains(w.Header().Get("Cache-Control"), "max-age=604800") {
		t.Fatal("uncached model")
	}
	for _, path := range []string{"/live2d/missing.png", "/media/no-video.mp4", "/art/missing.webp"} {
		status(t, request(s, "GET", path, "", nil), 404)
	}
	c := login(t, s)
	draft := create(t, s, c, "article", "draft")
	if _, err := s.store.db.Exec("UPDATE entries SET title=?,body=? WHERE id='hello-world'", "C++ & <Go>", "## 编程\n\n读一读 [代码](https://example.com)，聊聊 \"C++\"。"); err != nil {
		t.Fatal(err)
	}
	for _, page := range []struct{ path, contains string }{
		{"/blog?tag=Web", "href=\"http://example.com/blog\""},
		{"/forum", "社区 · 潘潘的小站"},
		{"/?entry=hello-world", "C&#43;&#43; &amp; &lt;Go&gt;"},
		{"/?entry=hello-world", "读一读 代码"},
		{"/?entry=source-reading", "http://example.com/?entry=source-reading"},
		{"/dashboard", "noindex"},
		{"/?entry=missing", "noindex"},
		{"/?entry=" + draft.ID, "noindex"},
	} {
		w = request(s, "GET", page.path, "", c)
		status(t, w, 200)
		html := w.Body.String()
		if !strings.Contains(html, page.contains) || strings.Contains(html, "SECRET_DRAFT_MARKER") || strings.Contains(html, "fallback") || !strings.Contains(html, "<body>app</body>") {
			t.Fatalf("%q metadata: %s", page.path, html)
		}
	}
	w = request(s, "GET", "/feed.xml", "", c)
	status(t, w, 200)
	if !strings.HasPrefix(w.Header().Get("Content-Type"), "application/rss+xml") {
		t.Fatal("wrong feed MIME")
	}
	var feed rssFeed
	if err := xml.Unmarshal(w.Body.Bytes(), &feed); err != nil {
		t.Fatal(err)
	}
	if feed.Version != "2.0" || len(feed.Articles) != 3 || feed.Articles[0].Title != "C++ & <Go>" || feed.Articles[0].Link != "http://example.com/?entry=hello-world" || feed.Articles[0].Published == "" || strings.Contains(w.Body.String(), "SECRET_DRAFT_MARKER") {
		t.Fatalf("feed = %+v", feed)
	}
	for _, path := range []string{"/blog", "/feed.xml"} {
		w = request(s, "HEAD", path, "", nil)
		etag := w.Header().Get("ETag")
		if etag == "" || w.Body.Len() != 0 {
			t.Fatalf("bad HEAD %q", path)
		}
		r := httptest.NewRequest(http.MethodGet, path, nil)
		r.Header.Set("If-None-Match", etag)
		w = httptest.NewRecorder()
		s.routes().ServeHTTP(w, r)
		status(t, w, 304)
	}
}
