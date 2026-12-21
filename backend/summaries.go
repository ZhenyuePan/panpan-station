package main

import (
	"context"
	"encoding/json"
	"net/http"
	"strconv"
)

// Lists need just enough Markdown for a card. Keep full bodies in the detail,
// admin and existing unversioned list responses. Search the whole body in SQLite
// and center the excerpt near the match, even when it is far below the fold.
type entrySummary struct {
	ID            string        `json:"id"`
	Kind          string        `json:"kind"`
	Title         string        `json:"title"`
	Preview       string        `json:"preview"`
	Characters    int           `json:"characters"`
	Tags          string        `json:"tags"`
	Author        string        `json:"author"`
	AuthorAvatar  string        `json:"authorAvatar"`
	Created       string        `json:"created"`
	Likes         int           `json:"likes"`
	ReplyCount    int           `json:"replyCount"`
	RecentReplies []replyAuthor `json:"recentReplies,omitempty"`
}

// One public profile per recent participant. Reply bodies stay on the detail page.
type replyAuthor struct {
	Author       string `json:"author"`
	AuthorAvatar string `json:"authorAvatar,omitempty"`
	Created      string `json:"created"`
}

func (s *server) listSummaries(w http.ResponseWriter, r *http.Request, kind, q string) {
	offset := 0
	if raw := r.URL.Query().Get("offset"); raw != "" {
		n, err := strconv.Atoi(raw)
		if err != nil || n < 0 {
			fail(w, http.StatusBadRequest, "无效的列表位置")
			return
		}
		offset = n
	}
	out, err := s.store.summaries(r.Context(), kind, q, offset, 100)
	if err != nil {
		if r.Context().Err() == nil {
			s.dbError(w, err)
		}
		return
	}

	respond(w, http.StatusOK, out)
}

func (st *store) summaries(ctx context.Context, kind, q string, offset, pageSize int) ([]entrySummary, error) {
	rows, err := st.db.QueryContext(ctx, `
        SELECT e.id,e.kind,e.title,
            substr(e.body, CASE WHEN ?1='' THEN 1 ELSE max(1, instr(lower(e.body),lower(?1))-28) END, 360),
            length(replace(replace(replace(replace(e.body,' ',''),char(10),''),char(13),''),char(9),'')),
            e.tags,u.name,u.avatar,e.created,
            (SELECT COUNT(*) FROM likes l WHERE l.entry_id=e.id),
            (SELECT COUNT(*) FROM replies p WHERE p.entry_id=e.id),
            CASE WHEN e.kind='thread' THEN (
                SELECT json_group_array(json_object('author',name,'authorAvatar',avatar,'created',last_reply))
                FROM (
                    SELECT a.name,a.avatar,max(p.created) AS last_reply
                    FROM replies p JOIN users a ON a.id=p.author_id
                    WHERE p.entry_id=e.id
                    GROUP BY p.author_id
                    ORDER BY last_reply DESC,max(p.rowid) DESC LIMIT 3
                )
            ) ELSE '[]' END
        FROM entries e JOIN users u ON u.id=e.author_id
        WHERE e.kind=?2 AND e.status='published' AND
          (?1='' OR instr(lower(e.title),lower(?1)) OR instr(lower(e.tags),lower(?1))
                 OR instr(lower(e.body),lower(?1)))
        ORDER BY e.created DESC, e.rowid DESC LIMIT ?3 OFFSET ?4`, q, kind, pageSize, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []entrySummary{}
	for rows.Next() {
		var e entrySummary
		var recent string
		if err = rows.Scan(&e.ID, &e.Kind, &e.Title, &e.Preview, &e.Characters, &e.Tags, &e.Author, &e.AuthorAvatar, &e.Created, &e.Likes, &e.ReplyCount, &recent); err != nil {
			return nil, err
		}
		if recent != "[]" {
			if err = json.Unmarshal([]byte(recent), &e.RecentReplies); err != nil {
				return nil, err
			}
		}
		out = append(out, e)
	}
	return out, rows.Err()
}
