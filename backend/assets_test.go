package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestStaticEncodingNegotiation(t *testing.T) {
	s := testServer(t)
	s.cfg.Static = t.TempDir()
	for _, path := range []string{"/assets/app.js", "/assets/site.css", "/live2d/a%20model.moc3"} {
		actual := httptest.NewRequest("GET", path, nil).URL.Path
		file := filepath.Join(s.cfg.Static, actual)
		if err := os.MkdirAll(filepath.Dir(file), 0755); err != nil {
			t.Fatal(err)
		}
		for _, ext := range []string{"", ".gz", ".br"} {
			if err := os.WriteFile(file+ext, []byte("contents"+ext), 0644); err != nil {
				t.Fatal(err)
			}
		}
		for _, tc := range []struct{ accept, encoding, body string }{
			{"", "", "contents"},
			{"br, gzip", "br", "contents.br"},
			{"gzip, br;q=0.2", "gzip", "contents.gz"},
			{"gzip;q=0, br;q=0", "", "contents"},
			{"deflate, gzip; q=1.0", "gzip", "contents.gz"},
			{"zstd", "", "contents"},
		} {
			req := httptest.NewRequest("GET", path, nil)
			req.Header.Set("Accept-Encoding", tc.accept)
			w := httptest.NewRecorder()
			s.routes().ServeHTTP(w, req)
			status(t, w, 200)
			if w.Header().Get("Vary") != "Accept-Encoding" || w.Header().Get("Content-Encoding") != tc.encoding || w.Body.String() != tc.body {
				t.Errorf("%s %s got %s %s", path, tc.accept, w.Header(), w.Body.String())
			}
		}
		req := httptest.NewRequest("GET", path, nil)
		req.Header.Set("Accept-Encoding", "gzip,br")
		req.Header.Set("Range", "bytes=0-2")
		w := httptest.NewRecorder()
		s.routes().ServeHTTP(w, req)
		if w.Code != http.StatusPartialContent || w.Body.String() != "con" || w.Header().Get("Content-Encoding") != "" {
			t.Fatalf("range was encoded for %s", path)
		}
		old := time.Now().Add(-time.Hour)
		if err := os.Chtimes(file+".br", old, old); err != nil {
			t.Fatal(err)
		}
		req = httptest.NewRequest("GET", path, nil)
		req.Header.Set("Accept-Encoding", "br,gzip")
		w = httptest.NewRecorder()
		s.routes().ServeHTTP(w, req)
		if w.Header().Get("Content-Encoding") != "gzip" {
			t.Fatal("stale sidecar")
		}
	}
}
