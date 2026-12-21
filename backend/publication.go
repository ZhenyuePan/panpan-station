package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/xml"
	"fmt"
	"html/template"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const siteName = "潘潘的小站"
const siteDescription = "潘潘的个人博客和技术社区。这里收藏源码阅读笔记、AI 推理实验，以及生活里有意思的小事。"

type pageMetadata struct {
	Title, Description, URL, Image, Kind string
	NoIndex                              bool
}

// Keep the SPA shell intact. Link unfurlers that do not execute JavaScript
// still see the public entry, independent of the visitor's login session.
var metaTemplate = template.Must(template.New("metadata").Parse(`<title>{{.Title}}</title>
    <meta name="description" content="{{.Description}}" />
    <meta property="og:site_name" content="潘潘的小站" />
    <meta property="og:locale" content="zh_CN" />
    <meta property="og:title" content="{{.Title}}" />
    <meta property="og:description" content="{{.Description}}" />
    <meta property="og:type" content="{{.Kind}}" />
    <meta property="og:image" content="{{.Image}}" />
    {{if .NoIndex}}<meta name="robots" content="noindex" />{{else}}<link rel="canonical" href="{{.URL}}" />
    <meta property="og:url" content="{{.URL}}" />{{end}}`))

func (s *server) metadata(r *http.Request) pageMetadata {
	base := s.cfg.SiteURL
	p := pageMetadata{Title: "一起折腾点有意思的 · " + siteName, Description: siteDescription, URL: base + "/", Image: base + "/panpan-avatar.jpg", Kind: "website"}
	if id := r.URL.Query().Get("entry"); id != "" {
		var title, body string
		err := s.store.db.QueryRowContext(r.Context(), "SELECT title,substr(body,1,4096) FROM entries WHERE id=? AND status='published'", id).Scan(&title, &body)
		if err != nil {
			p.NoIndex = true
			return p
		}
		p.Kind = "article"
		p.Title = title + " · " + siteName
		if text, _ := previewMarkdown(body, 145); text != "" {
			p.Description = text
		}
		p.URL = base + "/?entry=" + url.QueryEscape(id)
		return p
	}
	path := strings.TrimSuffix(r.URL.Path, "/")
	switch path {
	case "":
		return p
	case "/blog", "/projects":
		path = "/blog"
		p.Title = "博客 · " + siteName
		p.Description = "阅读潘潘的技术笔记与生活随笔，按标签、年份或关键词查找文章。"
	case "/forum":
		p.Title = "社区 · " + siteName
		p.Description = "一起交流源码阅读、工程实践和生活里的新发现。"
	case "/about":
		p.Title = "关于 · " + siteName
		p.Description = "认识潘潘，看看我最近在读的源码和感兴趣的工程问题。"
	case "/life":
		p.Title = "人生档案 · " + siteName
		p.NoIndex = true
	default:
		p.NoIndex = true
	}
	p.URL = base + path
	return p
}

func (s *server) servePage(w http.ResponseWriter, r *http.Request) {
	const start = "<!-- station:metadata -->"
	const end = "<!-- /station:metadata -->"
	path := filepath.Join(s.cfg.Static, "index.html")
	file, err := os.ReadFile(path)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Cache-Control", "no-cache")
	if before, after, ok := bytes.Cut(file, []byte(start)); ok {
		if _, tail, ok := bytes.Cut(after, []byte(end)); ok {
			var out bytes.Buffer
			out.Write(before)
			if err := metaTemplate.Execute(&out, s.metadata(r)); err == nil {
				out.Write(tail)
				file = out.Bytes()
			}
		}
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	serveDocument(w, r, "index.html", file)
}

func serveDocument(w http.ResponseWriter, r *http.Request, name string, data []byte) {
	w.Header().Set("ETag", fmt.Sprintf("\"%x\"", sha256.Sum256(data)))
	http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(data))
}

type rssItem struct {
	Title       string `xml:"title"`
	Link        string `xml:"link"`
	GUID        string `xml:"guid"`
	Published   string `xml:"pubDate,omitempty"`
	Description string `xml:"description"`
}
type rssFeed struct {
	XMLName     xml.Name  `xml:"rss"`
	Version     string    `xml:"version,attr"`
	Title       string    `xml:"channel>title"`
	Link        string    `xml:"channel>link"`
	Description string    `xml:"channel>description"`
	Language    string    `xml:"channel>language"`
	Articles    []rssItem `xml:"channel>item"`
}

func (s *server) feed(w http.ResponseWriter, r *http.Request) {
	entries, err := s.store.summaries(r.Context(), "article", "", 0, 30)
	if err != nil {
		s.dbError(w, err)
		return
	}
	feed := rssFeed{Version: "2.0", Title: siteName, Link: s.cfg.SiteURL + "/blog", Description: siteDescription, Language: "zh-CN"}
	for _, e := range entries {
		link := s.cfg.SiteURL + "/?entry=" + url.QueryEscape(e.ID)
		summary, _ := previewMarkdown(e.Preview, 180)
		item := rssItem{Title: e.Title, Link: link, GUID: link, Description: template.HTMLEscapeString(summary)}
		if created, err := time.Parse(time.RFC3339, e.Created); err == nil {
			item.Published = created.UTC().Format(time.RFC1123Z)
		}
		feed.Articles = append(feed.Articles, item)
	}
	doc, err := xml.Marshal(feed)
	if err != nil {
		http.Error(w, "无法生成订阅源", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=300")
	w.Header().Set("Content-Type", "application/rss+xml; charset=utf-8")
	serveDocument(w, r, "feed.xml", append([]byte(xml.Header), doc...))
}
