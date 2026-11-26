import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase.js";

const KEY = "dsa60-tracker";

// done = { "lc217": "2026-11-25T10:00:00.000Z", ... }  (value = when it was completed)
function loadLocal() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY)) || {};
    const now = new Date().toISOString();
    for (const k in o) if (o[k] === true) o[k] = now; // old format
    return o;
  } catch { return {}; }
}

const fail = (error) => (error ? { error: error.message } : {});

export function useProgress() {
  const [done, setDone] = useState(() => (supabase ? {} : loadLocal()));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!supabase);   // checking for an existing session
  const [recovery, setRecovery] = useState(false);       // arrived via "reset password" email
  // local | connecting | synced | error
  const [status, setStatus] = useState(supabase ? "connecting" : "local");

  // ---- no Supabase keys: browser-only mode ----
  useEffect(() => {
    if (supabase) return;
    try { localStorage.setItem(KEY, JSON.stringify(done)); } catch {}
  }, [done]);

  // ---- session ----
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // ---- load this user's progress whenever the signed-in user changes ----
  useEffect(() => {
    if (!supabase) return;
    if (!user) { setDone({}); setStatus("connecting"); return; }
    let alive = true;
    setStatus("connecting");
    supabase.from("progress").select("item_id, completed_at").then(({ data, error }) => {
      if (!alive) return;
      if (error) { console.error(error); setStatus("error"); return; }
      setDone(Object.fromEntries(data.map((r) => [r.item_id, r.completed_at])));
      setStatus("synced");
    });
    return () => { alive = false; };
  }, [user?.id]);

  const toggle = useCallback(async (id) => {
    const wasDone = done[id];
    const next = { ...done };
    if (wasDone) delete next[id]; else next[id] = new Date().toISOString();
    setDone(next);
    if (!supabase || !user) return;

    const { error } = wasDone
      ? await supabase.from("progress").delete().eq("item_id", id)
      : await supabase.from("progress").upsert({ user_id: user.id, item_id: id, completed_at: next[id] });
    if (error) {
      console.error(error);
      setDone((d) => { const r = { ...d }; wasDone ? (r[id] = wasDone) : delete r[id]; return r; });
      setStatus("error");
    } else setStatus("synced");
  }, [done, user]);

  // subject: "sql" resets only SQL progress (keys start with "sq"), "dsa" only DSA progress, undefined resets everything
  const reset = useCallback(async (subject) => {
    const isSql = (k) => k.startsWith("sq");
    const drop = (k) => !subject || (subject === "sql" ? isSql(k) : !isSql(k));
    setDone((d) => Object.fromEntries(Object.entries(d).filter(([k]) => !drop(k))));
    if (supabase && user) {
      let q = supabase.from("progress").delete().eq("user_id", user.id);
      if (subject === "sql") q = q.like("item_id", "sq%");
      else if (subject === "dsa") q = q.not("item_id", "like", "sq%");
      const { error } = await q;
      if (error) { console.error(error); setStatus("error"); }
    }
  }, [user]);

  // ---- account actions: each returns { error } or { info } ----
  const signUp = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signUp({
      email, password, options: { emailRedirectTo: window.location.origin },
    });
    if (error) return fail(error);
    if (!data.session) return { info: "Account created. Check your email and click the confirmation link, then sign in." };
    return {};
  }, []);

  const signIn = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return fail(error);
  }, []);

  const forgotPassword = useCallback(async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    return error ? fail(error) : { info: "If that email has an account, a reset link is on its way." };
  }, []);

  const updatePassword = useCallback(async (password) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (!error) setRecovery(false);
    return fail(error);
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
  }, []);

  return {
    configured: !!supabase, loading, user, recovery, status, done,
    toggle, reset, signUp, signIn, forgotPassword, updatePassword, signOut,
  };
}
