package main

import (
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

// The same resource URL is used by the app on a static host and in production.
// Prefer the smallest encoding of equal quality, without touching video ranges.
func serveEncodedAsset(w http.ResponseWriter, r *http.Request, path string, modified time.Time) bool {
	var contentType string
	switch filepath.Ext(path) {
	case ".moc3":
		contentType = "application/octet-stream"
	case ".css":
		contentType = "text/css; charset=utf-8"
	case ".js":
		contentType = "text/javascript; charset=utf-8"
	default:
		return false
	}
	w.Header().Add("Vary", "Accept-Encoding")
	if r.Header.Get("Range") != "" {
		return false
	}
	var gzip, br float64
	for _, value := range strings.Split(r.Header.Get("Accept-Encoding"), ",") {
		coding, params, _ := strings.Cut(strings.ToLower(value), ";")
		q := 1.0
		if params != "" {
			_, weight, ok := strings.Cut(params, "=")
			if !ok {
				continue
			}
			var err error
			q, err = strconv.ParseFloat(strings.TrimSpace(weight), 64)
			if err != nil || q < 0 || q > 1 {
				continue
			}
		}
		switch strings.TrimSpace(coding) {
		case "gzip":
			gzip = q
		case "br":
			br = q
		}
	}
	options := []struct {
		coding, suffix string
		q              float64
	}{{"br", ".br", br}, {"gzip", ".gz", gzip}}
	if gzip > br {
		options[0], options[1] = options[1], options[0]
	}
	for _, opt := range options {
		if !(opt.q > 0) {
			continue
		}
		encoded := path + opt.suffix
		info, err := os.Stat(encoded)
		if err != nil || !info.Mode().IsRegular() || info.ModTime().Before(modified) {
			continue
		}
		w.Header().Set("Content-Encoding", opt.coding)
		w.Header().Set("Content-Type", contentType)
		http.ServeFile(w, r, encoded)
		return true
	}
	return false
}
