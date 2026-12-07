package main

import (
	"bytes"
	"context"
	"crypto/tls"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/smtp"
	"strings"
	"time"
)

func (s *server) smtpConfigured() bool {
	return s.cfg.SMTPHost != "" && s.cfg.SMTPUser != "" && s.cfg.SMTPPass != "" && s.cfg.NotifyEmail != ""
}

func encodeHeaderUTF8(text string) string {
	return "=?UTF-8?B?" + base64.StdEncoding.EncodeToString([]byte(text)) + "?="
}

func (s *server) sendEmail(subject, body string) error {
	if !s.smtpConfigured() {
		return fmt.Errorf("未配置 SMTP 发信账号或授权码（SMTP_USER / SMTP_PASS）")
	}
	port := s.cfg.SMTPPort
	if port == "" {
		port = "465"
	}
	from := s.cfg.SMTPFrom
	if from == "" {
		from = s.cfg.SMTPUser
	}
	to := s.cfg.NotifyEmail
	addr := net.JoinHostPort(s.cfg.SMTPHost, port)

	msg := strings.Join([]string{
		"From: " + encodeHeaderUTF8("小潘 · 潘潘的小站") + " <" + from + ">",
		"To: <" + to + ">",
		"Subject: " + encodeHeaderUTF8(subject),
		"MIME-Version: 1.0",
		"Content-Type: text/plain; charset=UTF-8",
		"Content-Transfer-Encoding: base64",
		"",
		base64.StdEncoding.EncodeToString([]byte(body)),
	}, "\r\n")

	auth := smtp.PlainAuth("", s.cfg.SMTPUser, s.cfg.SMTPPass, s.cfg.SMTPHost)
	tlsCfg := &tls.Config{ServerName: s.cfg.SMTPHost, MinVersion: tls.VersionTLS12}
	dialer := &net.Dialer{Timeout: 12 * time.Second}

	var client *smtp.Client
	if port == "465" {
		conn, err := tls.DialWithDialer(dialer, "tcp", addr, tlsCfg)
		if err != nil {
			return fmt.Errorf("连接邮件服务器失败: %w", err)
		}
		_ = conn.SetDeadline(time.Now().Add(15 * time.Second))
		c, err := smtp.NewClient(conn, s.cfg.SMTPHost)
		if err != nil {
			conn.Close()
			return fmt.Errorf("SMTP 握手失败: %w", err)
		}
		client = c
	} else {
		conn, err := dialer.Dial("tcp", addr)
		if err != nil {
			return fmt.Errorf("连接邮件服务器失败: %w", err)
		}
		_ = conn.SetDeadline(time.Now().Add(15 * time.Second))
		c, err := smtp.NewClient(conn, s.cfg.SMTPHost)
		if err != nil {
			conn.Close()
			return fmt.Errorf("SMTP 握手失败: %w", err)
		}
		if ok, _ := c.Extension("STARTTLS"); ok {
			if err := c.StartTLS(tlsCfg); err != nil {
				c.Close()
				return fmt.Errorf("STARTTLS 失败: %w", err)
			}
		}
		client = c
	}
	defer client.Close()

	if err := client.Auth(auth); err != nil {
		return fmt.Errorf("SMTP 认证失败，请检查邮箱账号与授权码: %w", err)
	}
	if err := client.Mail(from); err != nil {
		return fmt.Errorf("发件人被拒绝: %w", err)
	}
	if err := client.Rcpt(to); err != nil {
		return fmt.Errorf("收件人被拒绝: %w", err)
	}
	wc, err := client.Data()
	if err != nil {
		return fmt.Errorf("写入邮件数据失败: %w", err)
	}
	if _, err := wc.Write([]byte(msg)); err != nil {
		wc.Close()
		return err
	}
	if err := wc.Close(); err != nil {
		return err
	}
	_ = client.Quit()
	return nil
}

// summarizeForEmail asks the configured DeepSeek agent for a short 1-sentence
// digest of a newly published forum post; degrades silently if unavailable.
func (s *server) summarizeForEmail(title, body string) string {
	if s.cfg.DeepKey == "" {
		return ""
	}
	ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
	defer cancel()
	payload, _ := json.Marshal(map[string]any{
		"model": s.cfg.Model,
		"messages": []modelMessage{
			{Role: "system", Content: "你是潘潘的小站助手小潘。用一句 40 字以内的简短中文概括用户新发布的帖子主题，不要输出任何额外解释。"},
			{Role: "user", Content: "标题：" + clipRunes(title, 120) + "\n正文：" + clipRunes(body, 1200)},
		},
		"stream":      false,
		"temperature": 0.2,
		"max_tokens":  80,
		"thinking":    map[string]string{"type": "disabled"},
	})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, s.cfg.DeepURL+"/chat/completions", bytes.NewReader(payload))
	if err != nil {
		return ""
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+s.cfg.DeepKey)
	resp, err := s.client.Do(req)
	if err != nil {
		return ""
	}
	defer resp.Body.Close()
	var out completion
	if err := json.NewDecoder(io.LimitReader(resp.Body, 256<<10)).Decode(&out); err != nil || resp.StatusCode != 200 || len(out.Choices) == 0 {
		return ""
	}
	return strings.TrimSpace(out.Choices[0].Message.Content)
}

func (s *server) notifyNewThread(e entry) {
	if !s.smtpConfigured() {
		return
	}
	summary := s.summarizeForEmail(e.Title, e.Body)
	link := s.cfg.SiteURL + "/?entry=" + e.ID
	var sb strings.Builder
	sb.WriteString("嗨站长，小潘检测到社区有新帖子发布：\n\n")
	sb.WriteString("标题：" + e.Title + "\n")
	sb.WriteString("作者：" + e.Author + "\n")
	if e.Tags != "" {
		sb.WriteString("标签：" + e.Tags + "\n")
	}
	sb.WriteString("时间：" + time.Now().Format("2006-01-02 15:04:05") + "\n")
	if summary != "" {
		sb.WriteString("\n小潘一句话摘要：\n" + summary + "\n")
	}
	sb.WriteString("\n正文预览：\n" + clipRunes(e.Body, 400) + "\n")
	sb.WriteString("\n直达链接：" + link + "\n")
	sb.WriteString("站长控制台：" + s.cfg.SiteURL + "/dashboard\n")

	if err := s.sendEmail("[潘潘的小站] 新帖子："+clipRunes(e.Title, 40), sb.String()); err != nil {
		log.Printf("notify new thread email failed: %v", err)
	}
}

func (s *server) notifyNewUser(u user) {
	if !s.smtpConfigured() {
		return
	}
	var total int
	_ = s.store.db.QueryRow("SELECT COUNT(*) FROM users").Scan(&total)
	body := fmt.Sprintf(
		"嗨站长，小潘检测到有新朋友注册了小站：\n\n昵称：%s\n用户 ID：%s\n注册时间：%s\n当前累计注册用户：%d 位\n\n前往控制台查看和管理用户：%s/dashboard\n",
		u.Name, u.ID, time.Now().Format("2006-01-02 15:04:05"), total, s.cfg.SiteURL,
	)
	if err := s.sendEmail("[潘潘的小站] 新用户注册："+u.Name, body); err != nil {
		log.Printf("notify new user email failed: %v", err)
	}
}

func (s *server) testEmail(w http.ResponseWriter, r *http.Request) {
	if s.require(w, r, true) == nil {
		return
	}
	if !s.smtpConfigured() {
		fail(w, 400, "尚未配置 SMTP 发信账号与授权码（请在服务器 .env 中设置 SMTP_USER 与 SMTP_PASS）")
		return
	}
	body := fmt.Sprintf(
		"你好站长！\n\n这是一封来自潘潘的小站（%s）的测试邮件。\n当你收到这封邮件，说明新帖子提醒和新用户注册提醒已经全部就绪！\n\n发送时间：%s\n",
		s.cfg.SiteURL, time.Now().Format("2006-01-02 15:04:05"),
	)
	if err := s.sendEmail("[潘潘的小站] 邮件通知测试成功", body); err != nil {
		fail(w, 502, err.Error())
		return
	}
	respond(w, 200, map[string]any{"ok": true, "to": s.cfg.NotifyEmail})
}
