package main

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

func (s *server) user(r *http.Request) *user {
	c, err := r.Cookie("panpan_session")
	if err != nil || len(c.Value) != 64 {
		return nil
	}
	var u user
	err = s.store.db.QueryRow("SELECT u.id,u.name,u.avatar,u.role FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=? AND s.expires>? AND u.banned=0", hash(c.Value), time.Now().Unix()).Scan(&u.ID, &u.Name, &u.Avatar, &u.Role)
	if err != nil {
		return nil
	}
	return &u
}
func (s *server) require(w http.ResponseWriter, r *http.Request, admin bool) *user {
	u := s.user(r)
	if u == nil {
		fail(w, 401, "先登录，再一起参与讨论吧")
		return nil
	}
	if admin && u.Role != "admin" {
		fail(w, 403, "这里是潘潘的专属工作台")
		return nil
	}
	return u
}
func (s *server) cookie(w http.ResponseWriter, name, value string, age int) {
	http.SetCookie(w, &http.Cookie{Name: name, Value: value, Path: "/", MaxAge: age, HttpOnly: true, Secure: strings.HasPrefix(s.cfg.SiteURL, "https://"), SameSite: http.SameSiteLaxMode})
}
func (s *server) session(w http.ResponseWriter, uid string) error {
	token := randomID()
	_, err := s.store.db.Exec("INSERT INTO sessions VALUES(?,?,?)", hash(token), uid, time.Now().Add(7*24*time.Hour).Unix())
	if err != nil {
		return err
	}
	s.cookie(w, "panpan_session", token, 7*86400)
	_, _ = s.store.db.Exec("DELETE FROM sessions WHERE expires<?", time.Now().Unix())
	return nil
}
func (s *server) adminLogin(w http.ResponseWriter, r *http.Request) {
	if !s.rate("login:"+ip(r), 8, 15*time.Minute) {
		fail(w, 429, "尝试次数过多，请 15 分钟后重试")
		return
	}
	var in struct {
		Key string `json:"key"`
	}
	if !decode(w, r, &in) {
		return
	}
	if subtle.ConstantTimeCompare([]byte(hash(strings.TrimSpace(in.Key))), []byte(hash(s.cfg.AdminKey))) != 1 {
		fail(w, 401, "站长密钥不正确")
		return
	}
	if err := s.session(w, "owner"); err != nil {
		s.dbError(w, err)
		return
	}
	respond(w, 200, user{ID: "owner", Name: "潘潘", Role: "admin"})
}
func (s *server) logout(w http.ResponseWriter, r *http.Request) {
	if c, err := r.Cookie("panpan_session"); err == nil {
		_, _ = s.store.db.Exec("DELETE FROM sessions WHERE token=?", hash(c.Value))
	}
	s.cookie(w, "panpan_session", "", -1)
	respond(w, 200, map[string]bool{"ok": true})
}

const pbkdf2Rounds = 100000

func pbkdf2SHA256(password, salt []byte, iter int) []byte {
	mac := hmac.New(sha256.New, password)
	mac.Write(salt)
	mac.Write([]byte{0, 0, 0, 1})
	u := mac.Sum(nil)
	dk := make([]byte, len(u))
	copy(dk, u)
	for i := 1; i < iter; i++ {
		mac.Reset()
		mac.Write(u)
		u = mac.Sum(u[:0])
		for j := range dk {
			dk[j] ^= u[j]
		}
	}
	return dk
}

func hashPassword(password string) (string, error) {
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	dk := pbkdf2SHA256([]byte(password), salt, pbkdf2Rounds)
	return "pbkdf2$" + hex.EncodeToString(salt) + "$" + hex.EncodeToString(dk), nil
}

func verifyPassword(password, encoded string) bool {
	parts := strings.Split(encoded, "$")
	if len(parts) != 3 || parts[0] != "pbkdf2" {
		return false
	}
	salt, err1 := hex.DecodeString(parts[1])
	want, err2 := hex.DecodeString(parts[2])
	if err1 != nil || err2 != nil || len(salt) != 16 || len(want) != 32 {
		return false
	}
	got := pbkdf2SHA256([]byte(password), salt, pbkdf2Rounds)
	return subtle.ConstantTimeCompare(got, want) == 1
}

var reservedUsernames = map[string]bool{
	"admin": true, "owner": true, "root": true, "system": true,
	"panpan": true, "潘潘": true, "小潘": true, "站长": true, "管理员": true,
}

func validateUsername(raw string) (display, key string, errMsg string) {
	display = strings.TrimSpace(raw)
	n := utf8.RuneCountInString(display)
	if n < 2 || n > 20 {
		return "", "", "用户名需要 2–20 个字符"
	}
	for _, r := range display {
		if unicode.IsSpace(r) || unicode.IsControl(r) {
			return "", "", "用户名不能包含空格或控制字符"
		}
	}
	key = strings.ToLower(display)
	if reservedUsernames[key] {
		return "", "", "该用户名已被保留，请换一个吧"
	}
	return display, key, ""
}

func (s *server) register(w http.ResponseWriter, r *http.Request) {
	if !s.rate("register:"+ip(r), 6, time.Hour) {
		fail(w, 429, "注册太频繁了，请稍后再试")
		return
	}
	var in struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if !decode(w, r, &in) {
		return
	}
	display, key, msg := validateUsername(in.Username)
	if msg != "" {
		fail(w, 400, msg)
		return
	}
	if len(in.Password) < 6 || len(in.Password) > 72 {
		fail(w, 400, "密码长度需要 6–72 位")
		return
	}
	var exists int
	if err := s.store.db.QueryRow("SELECT COUNT(*) FROM credentials WHERE username=?", key).Scan(&exists); err != nil {
		s.dbError(w, err)
		return
	}
	if exists > 0 {
		fail(w, 409, "这个用户名已经被注册了，换一个或者直接登录吧")
		return
	}
	passHash, err := hashPassword(in.Password)
	if err != nil {
		fail(w, 500, "密码处理失败，请重试")
		return
	}
	uid := "u:" + randomID()[:16]
	tx, err := s.store.db.Begin()
	if err != nil {
		s.dbError(w, err)
		return
	}
	defer tx.Rollback()
	if _, err = tx.Exec("INSERT INTO users(id,name,avatar,role) VALUES(?,?,?,'member')", uid, display, ""); err != nil {
		s.dbError(w, err)
		return
	}
	if _, err = tx.Exec("INSERT INTO credentials(username,user_id,pass_hash,created) VALUES(?,?,?,?)", key, uid, passHash, time.Now().UTC().Format(time.RFC3339)); err != nil {
		if strings.Contains(err.Error(), "UNIQUE") {
			fail(w, 409, "这个用户名已经被注册了，换一个或者直接登录吧")
			return
		}
		s.dbError(w, err)
		return
	}
	if err = tx.Commit(); err != nil {
		s.dbError(w, err)
		return
	}
	if err = s.session(w, uid); err != nil {
		s.dbError(w, err)
		return
	}
	created := user{ID: uid, Name: display, Role: "member"}
	go s.notifyNewUser(created)
	respond(w, 201, created)
}

func (s *server) userLogin(w http.ResponseWriter, r *http.Request) {
	if !s.rate("login:"+ip(r), 10, 15*time.Minute) {
		fail(w, 429, "尝试次数过多，请 15 分钟后重试")
		return
	}
	var in struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if !decode(w, r, &in) {
		return
	}
	key := strings.ToLower(strings.TrimSpace(in.Username))
	if key == "" || in.Password == "" {
		fail(w, 400, "请输入用户名和密码")
		return
	}
	var uid, name, avatar, role, passHash string
	var banned int
	err := s.store.db.QueryRow(
		"SELECT u.id,u.name,u.avatar,u.role,u.banned,c.pass_hash FROM credentials c JOIN users u ON u.id=c.user_id WHERE c.username=?",
		key,
	).Scan(&uid, &name, &avatar, &role, &banned, &passHash)
	if err != nil {
		if err != sql.ErrNoRows {
			s.dbError(w, err)
			return
		}
		fail(w, 401, "用户名或密码不正确")
		return
	}
	if !verifyPassword(in.Password, passHash) {
		fail(w, 401, "用户名或密码不正确")
		return
	}
	if banned != 0 {
		fail(w, 403, "该账号已被站长封禁，无法登录")
		return
	}
	if err = s.session(w, uid); err != nil {
		s.dbError(w, err)
		return
	}
	respond(w, 200, user{ID: uid, Name: name, Avatar: avatar, Role: role})
}

func (s *server) removeOldAvatar(avatarURL string) {
	if !strings.HasPrefix(avatarURL, "/avatars/") {
		return
	}
	base := filepath.Base(avatarURL)
	if base == "" || base == "." || base == "/" || base != strings.TrimPrefix(avatarURL, "/avatars/") {
		return
	}
	_ = os.Remove(filepath.Join(s.cfg.Data, "avatars", base))
}

func (s *server) uploadAvatar(w http.ResponseWriter, r *http.Request) {
	u := s.require(w, r, false)
	if u == nil {
		return
	}
	if !s.rate("avatar:"+u.ID, 15, time.Hour) {
		fail(w, 429, "更换头像太频繁了，稍后再试")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, 600<<10)
	if err := r.ParseMultipartForm(600 << 10); err != nil {
		fail(w, 400, "图片体积不能超过 512KB")
		return
	}
	f, _, err := r.FormFile("avatar")
	if err != nil {
		fail(w, 400, "请选择要上传的头像图片")
		return
	}
	defer f.Close()
	data, err := io.ReadAll(io.LimitReader(f, (512<<10)+1))
	if err != nil || len(data) == 0 {
		fail(w, 400, "无法读取图片文件")
		return
	}
	if len(data) > 512<<10 {
		fail(w, 400, "图片体积不能超过 512KB")
		return
	}
	mime := http.DetectContentType(data)
	var ext string
	switch mime {
	case "image/jpeg":
		ext = ".jpg"
	case "image/png":
		ext = ".png"
	case "image/webp":
		ext = ".webp"
	default:
		fail(w, 400, "仅支持 JPG、PNG 或 WebP 格式图片")
		return
	}
	dir := filepath.Join(s.cfg.Data, "avatars")
	if err := os.MkdirAll(dir, 0o700); err != nil {
		s.dbError(w, err)
		return
	}
	filename := randomID()[:20] + ext
	if err := os.WriteFile(filepath.Join(dir, filename), data, 0o600); err != nil {
		s.dbError(w, err)
		return
	}
	newURL := "/avatars/" + filename
	if _, err := s.store.db.Exec("UPDATE users SET avatar=? WHERE id=?", newURL, u.ID); err != nil {
		_ = os.Remove(filepath.Join(dir, filename))
		s.dbError(w, err)
		return
	}
	s.removeOldAvatar(u.Avatar)
	u.Avatar = newURL
	respond(w, 200, u)
}

func (s *server) resetAvatar(w http.ResponseWriter, r *http.Request) {
	u := s.require(w, r, false)
	if u == nil {
		return
	}
	if _, err := s.store.db.Exec("UPDATE users SET avatar='' WHERE id=?", u.ID); err != nil {
		s.dbError(w, err)
		return
	}
	s.removeOldAvatar(u.Avatar)
	u.Avatar = ""
	respond(w, 200, u)
}

func (s *server) serveAvatar(w http.ResponseWriter, r *http.Request) {
	file := r.PathValue("file")
	if file == "" || filepath.Base(file) != file || strings.Contains(file, "..") {
		http.NotFound(w, r)
		return
	}
	ext := filepath.Ext(file)
	if ext != ".jpg" && ext != ".png" && ext != ".webp" {
		http.NotFound(w, r)
		return
	}
	stem := strings.TrimSuffix(file, ext)
	if len(stem) < 8 || len(stem) > 40 {
		http.NotFound(w, r)
		return
	}
	for _, ch := range stem {
		if !((ch >= '0' && ch <= '9') || (ch >= 'a' && ch <= 'f')) {
			http.NotFound(w, r)
			return
		}
	}
	p := filepath.Join(s.cfg.Data, "avatars", file)
	if info, err := os.Stat(p); err != nil || info.IsDir() {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	http.ServeFile(w, r, p)
}
func (s *server) qqLogin(w http.ResponseWriter, r *http.Request) {
	if s.cfg.QQID == "" || s.cfg.QQSecret == "" {
		fail(w, 503, "QQ 登录将在域名与应用审核完成后开放")
		return
	}
	state := randomID()
	_, _ = s.store.db.Exec("DELETE FROM oauth_states WHERE expires<?", time.Now().Unix())
	if _, err := s.store.db.Exec("INSERT INTO oauth_states VALUES(?,?)", hash(state), time.Now().Add(10*time.Minute).Unix()); err != nil {
		s.dbError(w, err)
		return
	}
	s.cookie(w, "panpan_oauth", state, 600)
	q := url.Values{"response_type": {"code"}, "client_id": {s.cfg.QQID}, "redirect_uri": {s.cfg.SiteURL + "/api/auth/qq/callback"}, "scope": {"get_user_info"}, "state": {state}}
	http.Redirect(w, r, "https://graph.qq.com/oauth2.0/authorize?"+q.Encode(), 302)
}
func (s *server) getJSON(r *http.Request, endpoint string, out any) error {
	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, endpoint, nil)
	if err != nil {
		return err
	}
	res, err := s.client.Do(req)
	if err != nil {
		return fmt.Errorf("QQ network error")
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return fmt.Errorf("QQ HTTP %d", res.StatusCode)
	}
	return json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(out)
}
func (s *server) qqCallback(w http.ResponseWriter, r *http.Request) {
	c, err := r.Cookie("panpan_oauth")
	state := r.URL.Query().Get("state")
	if err != nil || len(state) != 64 || subtle.ConstantTimeCompare([]byte(state), []byte(c.Value)) != 1 {
		fail(w, 400, "登录校验失效，请重新发起 QQ 登录")
		return
	}
	s.cookie(w, "panpan_oauth", "", -1)
	res, err := s.store.db.Exec("DELETE FROM oauth_states WHERE token=? AND expires>?", hash(state), time.Now().Unix())
	if err != nil {
		s.dbError(w, err)
		return
	}
	n, _ := res.RowsAffected()
	if n != 1 || s.cfg.QQID == "" || s.cfg.QQSecret == "" || r.URL.Query().Get("code") == "" {
		fail(w, 400, "登录已取消或已过期")
		return
	}
	q := url.Values{"grant_type": {"authorization_code"}, "client_id": {s.cfg.QQID}, "client_secret": {s.cfg.QQSecret}, "code": {r.URL.Query().Get("code")}, "redirect_uri": {s.cfg.SiteURL + "/api/auth/qq/callback"}, "fmt": {"json"}, "need_openid": {"1"}}
	var tok struct {
		AccessToken string `json:"access_token"`
		OpenID      string `json:"openid"`
	}
	if s.getJSON(r, "https://graph.qq.com/oauth2.0/token?"+q.Encode(), &tok) != nil || tok.AccessToken == "" || tok.OpenID == "" {
		fail(w, 502, "QQ 授权失败，请重试")
		return
	}
	var profile struct {
		Ret      int    `json:"ret"`
		Nickname string `json:"nickname"`
		Avatar   string `json:"figureurl_qq_2"`
	}
	q = url.Values{"access_token": {tok.AccessToken}, "oauth_consumer_key": {s.cfg.QQID}, "openid": {tok.OpenID}}
	if s.getJSON(r, "https://graph.qq.com/user/get_user_info?"+q.Encode(), &profile) != nil || profile.Ret != 0 || profile.Nickname == "" {
		fail(w, 502, "获取 QQ 资料失败")
		return
	}
	uid := "qq:" + hash(s.cfg.QQID + ":" + tok.OpenID)[:32]
	role := "member"
	if s.cfg.QQAdmin != "" && tok.OpenID == s.cfg.QQAdmin {
		role = "admin"
	}
	if !strings.HasPrefix(profile.Avatar, "https://") {
		profile.Avatar = ""
	}
	var banned int
	_ = s.store.db.QueryRow("SELECT banned FROM users WHERE id=?", uid).Scan(&banned)
	if banned != 0 {
		fail(w, 403, "该账号已被站长封禁，无法登录")
		return
	}
	_, err = s.store.db.Exec("INSERT INTO users(id,name,avatar,role) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,avatar=excluded.avatar,role=excluded.role", uid, profile.Nickname, profile.Avatar, role)
	if err != nil {
		s.dbError(w, err)
		return
	}
	if err = s.session(w, uid); err != nil {
		s.dbError(w, err)
		return
	}
	http.Redirect(w, r, "/", 302)
}
