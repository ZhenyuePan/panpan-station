import { useEffect, useRef, useState } from "react";
import type { Draft, Entry, User } from "@/types";
import { draftKey, initialDraft, readDraft, saveLocal } from "@/lib/drafts";

export function useDraft() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [savedLocal, setSavedLocal] = useState(false);
  const [preview, setPreview] = useState(false);
  const [editorError, setEditorError] = useState("");
  const [editingWithGuide, setEditingWithGuide] = useState(false);
  const active = useRef({ key: "", source: initialDraft("article") });
  const dirty =
    draft !== null &&
    (draft.body !== active.current.source.body ||
      draft.title !== active.current.source.title ||
      draft.tags !== active.current.source.tags);

  useEffect(() => {
    if (!draft) return;
    const key = active.current.key;
    setSavedLocal(false);
    if (!dirty) {
      saveLocal(key, null);
      return;
    }
    function flush() {
      return saveLocal(key, draft);
    }
    const timer = window.setTimeout(() => setSavedLocal(flush()), 600);
    window.addEventListener("pagehide", flush);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", flush);
    };
  }, [draft, dirty]);

  function begin(
    owner: User,
    kind: Draft["kind"],
    existing?: Entry,
    proposal?: Draft,
  ) {
    const source = initialDraft(kind, existing);
    const key = draftKey(owner.id, source);
    const saved = readDraft(key, source);
    let next = proposal || source;
    if (
      saved &&
      proposal &&
      !confirm("本机已有未发布的文章。用新生成的草稿替换它吗？")
    )
      return;
    if (saved && !proposal) {
      if (
        !existing ||
        confirm(
          "本机有未提交的修改。确定恢复这些修改吗？取消将使用服务器版本。",
        )
      )
        next = saved;
    }
    active.current = { source, key };
    setEditorError("");
    setPreview(false);
    setEditingWithGuide(false);
    setDraft(next);
    return true;
  }

  function close(submitted = false) {
    const ok = saveLocal(
      active.current.key,
      submitted || !dirty ? null : draft,
    );
    if (
      !submitted &&
      !ok &&
      dirty &&
      !confirm("浏览器无法暂存草稿。关闭后会失去本次修改，仍要关闭吗？")
    )
      return false;
    setDraft(null);
    setEditingWithGuide(false);
    return true;
  }
  return {
    draft,
    setDraft,
    begin,
    close,
    dirty,
    savedLocal,
    preview,
    setPreview,
    editorError,
    setEditorError,
    editingWithGuide,
    setEditingWithGuide,
  };
}
