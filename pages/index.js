import { useState, useRef, useEffect } from "react";
import Head from "next/head";

const WELCOME = { role: "assistant", content: `مرحباً بك في نظام تشخيص التكييف الاحترافي\n\nأنا هنا كخبير تكييف ميداني — سأطرح عليك أسئلة تشخيصية خطوة بخطوة حتى نصل معاً للسبب الدقيق.\n\n**أقدر أشخّص:**\n• شيلرات مبردة بالهواء والماء — جميع الماركات والموديلات\n• بكجات وروف توب (Package / Rooftop Units)\n• وحدات AHU ومعالجة الهواء\n\n**ابدأ بإخباري:**\nما نوع الوحدة اللي قدامك؟ وما المشكلة؟\n\nيمكنك أيضاً **إرسال صورة** للوحدة أو لوحة التحكم أو كود الخطأ وسأحللها فوراً.` };

const QUICK = [
  { label: "شيلر لا يبرد", icon: "🧊" },
  { label: "Trip مجهول السبب", icon: "⚡" },
  { label: "ضغط منخفض", icon: "📉" },
  { label: "ضغط مرتفع", icon: "📈" },
  { label: "كود خطأ على الشاشة", icon: "🔴" },
  { label: "AHU لا يعمل", icon: "💨" },
];

function fmt(t) {
  return t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br/>");
}

function LoginScreen({ onLogin }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!pw.trim()) return;
    setLoading(true); setErr("");
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw, messages: [{ role: "user", content: "ping" }] }),
    });
    setLoading(false);
    if (res.status === 401) { setErr("كلمة المرور غير صحيحة ❌"); return; }
    onLogin(pw);
  };

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
      <div style={{ width:"100%", maxWidth:400, background:"var(--surface)", border:"1px solid var(--border)", borderRadius:16, padding:"40px 32px", display:"flex", flexDirection:"column", alignItems:"center", gap:16, boxShadow:"0 24px 64px rgba(0,0,0,0.7)" }}>
        <div style={{ width:64, height:64, background:"linear-gradient(135deg,#f0a500,#e8850a)", borderRadius:16, display:"flex", alignItems:"center", justifyContent:"center", fontSize:30, boxShadow:"0 0 30px rgba(240,165,0,0.3)" }}>🔧</div>
        <h1 style={{ color:"var(--text)", fontSize:20, fontWeight:700, direction:"rtl", textAlign:"center" }}>نظام تشخيص التكييف</h1>
        <p style={{ color:"var(--text2)", fontSize:12, fontFamily:"monospace" }}>HVAC Professional Diagnostic System</p>
        <div style={{ width:"100%", height:1, background:"var(--border)" }} />
        <p style={{ color:"var(--text2)", fontSize:13, direction:"rtl", alignSelf:"flex-end" }}>كلمة المرور</p>
        <input
          type="password" value={pw}
          onChange={e => setPw(e.target.value)}
          onKeyDown={e => e.key === "Enter" && submit()}
          placeholder="أدخل كلمة المرور..."
          style={{ width:"100%", background:"var(--surface2)", border:`1px solid ${err ? "var(--red)" : "var(--border2)"}`, borderRadius:10, padding:"11px 15px", color:"var(--text)", fontSize:15, fontFamily:"IBM Plex Sans Arabic,sans-serif", outline:"none", direction:"rtl" }}
          autoFocus
        />
        {err && <p style={{ color:"var(--red)", fontSize:13, direction:"rtl", alignSelf:"flex-end" }}>{err}</p>}
        <button onClick={submit} disabled={loading}
          style={{ width:"100%", background:"linear-gradient(135deg,#f0a500,#e8850a)", border:"none", borderRadius:10, padding:12, color:"#000", fontSize:15, fontWeight:700, cursor:"pointer", fontFamily:"IBM Plex Sans Arabic,sans-serif", direction:"rtl" }}>
          {loading ? "جارٍ التحقق..." : "دخول →"}
        </button>
      </div>
    </div>
  );
}

function App({ password }) {
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState(null);
  const [imgPreview, setImgPreview] = useState(null);
  const [session, setSession] = useState(1);
  const fileRef = useRef();
  const bottomRef = useRef();

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages, loading]);

  const handleFile = e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = ev => { setImage({ data: ev.target.result.split(",")[1], type: f.type }); setImgPreview(ev.target.result); };
    r.readAsDataURL(f);
  };

  const clearImg = () => { setImage(null); setImgPreview(null); if (fileRef.current) fileRef.current.value = ""; };

  const send = async (override) => {
    const text = (override ?? input).trim();
    if (!text && !image) return;
    const userContent = [];
    if (image) userContent.push({ type:"image", source:{ type:"base64", media_type:image.type, data:image.data } });
    if (text) userContent.push({ type:"text", text });
    const userMsg = { role:"user", content:userContent, _preview:imgPreview, _text:text };
    const next = [...messages, userMsg];
    setMessages(next); setInput(""); setImage(null); setImgPreview(null);
    if (fileRef.current) fileRef.current.value = "";
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method:"POST", headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({ password, messages: next.map(m => ({ role:m.role, content:m.content })) }),
      });
      const data = await res.json();
      setMessages(p => [...p, { role:"assistant", content: data.reply || "⚠️ خطأ" }]);
    } catch { setMessages(p => [...p, { role:"assistant", content:"⚠️ تعذر الاتصال" }]); }
    finally { setLoading(false); }
  };

  const reset = () => { setMessages([WELCOME]); setInput(""); setImage(null); setImgPreview(null); setSession(s=>s+1); };
  const msgCount = messages.filter(m=>m.role==="user").length;

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"IBM Plex Sans Arabic,sans-serif", padding:12 }}>
      <div style={{ width:"100%", maxWidth:820, height:"97vh", display:"flex", flexDirection:"column", background:"var(--surface)", border:"1px solid var(--border)", borderRadius:16, overflow:"hidden", boxShadow:"0 24px 64px rgba(0,0,0,0.7)" }}>

        {/* HEADER */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"14px 20px", background:"var(--surface2)", borderBottom:"1px solid var(--border)", flexShrink:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <div style={{ width:42, height:42, background:"linear-gradient(135deg,#f0a500,#e8850a)", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, boxShadow:"0 0 20px rgba(240,165,0,0.25)" }}>🔧</div>
            <div>
              <div style={{ color:"var(--text)", fontSize:15, fontWeight:700, direction:"rtl" }}>نظام تشخيص التكييف الاحترافي</div>
              <div style={{ color:"var(--text2)", fontSize:11, fontFamily:"monospace", marginTop:2 }}>HVAC · CHILLER · PACKAGE · AHU</div>
            </div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            {msgCount > 0 && <div style={{ background:"rgba(240,165,0,0.12)", border:"1px solid rgba(240,165,0,0.2)", color:"var(--accent)", fontSize:11, fontFamily:"monospace", padding:"4px 10px", borderRadius:20 }}>{msgCount} سؤال</div>}
            <button onClick={reset} style={{ background:"rgba(248,81,73,0.1)", border:"1px solid rgba(248,81,73,0.25)", color:"#f85149", borderRadius:8, padding:"6px 14px", cursor:"pointer", fontSize:12.5, fontFamily:"IBM Plex Sans Arabic,sans-serif", direction:"rtl" }}>＋ جلسة جديدة</button>
          </div>
        </div>

        {/* STATUS */}
        <div style={{ display:"flex", alignItems:"center", gap:6, padding:"7px 20px", background:"rgba(63,185,80,0.06)", borderBottom:"1px solid rgba(63,185,80,0.12)", flexShrink:0 }}>
          <div style={{ width:7, height:7, background:"var(--green)", borderRadius:"50%", boxShadow:"0 0 6px var(--green)", animation:"blink 2s ease-in-out infinite" }} />
          <span style={{ color:"var(--green)", fontSize:11, fontFamily:"monospace", direction:"rtl" }}>خبير التشخيص متصل — جاهز للتحليل</span>
        </div>

        {/* MESSAGES */}
        <div style={{ flex:1, overflowY:"auto", padding:20, display:"flex", flexDirection:"column", gap:16 }}>
          {messages.map((m, i) => {
            const isAI = m.role === "assistant";
            return (
              <div key={`${session}-${i}`} style={{ display:"flex", gap:12, flexDirection: isAI ? "row" : "row-reverse", alignItems:"flex-start" }}>
                <div style={{ width:36, height:36, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:17, flexShrink:0, background: isAI ? "linear-gradient(135deg,#1c2128,#21262d)" : "var(--surface2)", border: isAI ? "1px solid rgba(240,165,0,0.3)" : "1px solid var(--border2)" }}>
                  {isAI ? "🔧" : "👤"}
                </div>
                <div style={{ maxWidth:"78%" }}>
                  <div style={{ fontSize:10, fontFamily:"monospace", color:"var(--text3)", marginBottom:4, direction:"rtl", textAlign: isAI ? "left" : "right" }}>
                    {isAI ? "خبير التشخيص" : "الفني الميداني"}
                  </div>
                  <div style={{ padding:"13px 17px", fontSize:14, lineHeight:1.75, direction:"rtl", textAlign:"right", background: isAI ? "var(--surface2)" : "linear-gradient(135deg,rgba(240,165,0,0.12),rgba(232,133,10,0.08))", border: `1px solid ${isAI ? "var(--border)" : "rgba(240,165,0,0.2)"}`, color:"var(--text)", borderRadius: isAI ? "4px 14px 14px 14px" : "14px 4px 14px 14px" }}>
                    {m._preview && <img src={m._preview} alt="" style={{ maxWidth:"100%", maxHeight:220, borderRadius:8, marginBottom:10, display:"block", border:"1px solid var(--border)" }} />}
                    {isAI ? <span dangerouslySetInnerHTML={{ __html: fmt(m.content) }} /> : <span>{m._text || (typeof m.content === "string" ? m.content : "")}</span>}
                  </div>
                </div>
              </div>
            );
          })}
          {loading && (
            <div style={{ display:"flex", gap:12, alignItems:"flex-start" }}>
              <div style={{ width:36, height:36, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:17, background:"linear-gradient(135deg,#1c2128,#21262d)", border:"1px solid rgba(240,165,0,0.3)" }}>🔧</div>
              <div>
                <div style={{ fontSize:10, fontFamily:"monospace", color:"var(--text3)", marginBottom:4 }}>خبير التشخيص</div>
                <div style={{ padding:"13px 17px", background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:"4px 14px 14px 14px", display:"flex", gap:5, alignItems:"center" }}>
                  {[0,1,2].map(j => <div key={j} style={{ width:7, height:7, background:"var(--accent)", borderRadius:"50%", animation:`dot 1.3s ease-in-out ${j*0.15}s infinite` }} />)}
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* IMAGE PREVIEW */}
        {imgPreview && (
          <div style={{ padding:"8px 20px", background:"var(--surface2)", borderTop:"1px solid var(--border)", display:"flex", alignItems:"center", gap:12, flexShrink:0, direction:"rtl" }}>
            <div style={{ position:"relative", display:"inline-block" }}>
              <img src={imgPreview} alt="" style={{ height:56, borderRadius:8, border:"1px solid var(--border2)", objectFit:"cover" }} />
              <button onClick={clearImg} style={{ position:"absolute", top:-6, right:-6, width:18, height:18, background:"var(--red)", border:"none", borderRadius:"50%", color:"white", fontSize:10, cursor:"pointer" }}>✕</button>
            </div>
            <span style={{ color:"var(--text2)", fontSize:12 }}>📎 صورة جاهزة للإرسال</span>
          </div>
        )}

        {/* QUICK STARTS */}
        {msgCount === 0 && (
          <div style={{ padding:"10px 20px 0", display:"flex", gap:7, flexWrap:"wrap", justifyContent:"flex-end", flexShrink:0 }}>
            {QUICK.map(q => (
              <button key={q.label} onClick={() => send(q.label)}
                style={{ background:"var(--surface2)", border:"1px solid var(--border2)", color:"var(--text2)", fontSize:12, padding:"5px 12px", borderRadius:20, cursor:"pointer", direction:"rtl", fontFamily:"IBM Plex Sans Arabic,sans-serif", display:"flex", alignItems:"center", gap:5 }}>
                <span>{q.icon}</span><span>{q.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* INPUT */}
        <div style={{ padding:"12px 20px 16px", borderTop:"1px solid var(--border)", flexShrink:0, background:"var(--surface2)" }}>
          <div style={{ display:"flex", gap:8, alignItems:"flex-end" }}>
            <button onClick={() => fileRef.current?.click()}
              style={{ width:44, height:44, background:"var(--surface)", border:"1px solid var(--border2)", borderRadius:10, cursor:"pointer", color:"var(--text2)", fontSize:18, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>📷</button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{ display:"none" }} />
            <textarea
              value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="اكتب قراءاتك أو صف المشكلة... (Enter للإرسال)"
              rows={1}
              onInput={e => { e.target.style.height="auto"; e.target.style.height=Math.min(e.target.scrollHeight,120)+"px"; }}
              style={{ flex:1, background:"var(--surface)", border:"1px solid var(--border2)", borderRadius:10, padding:"11px 15px", color:"var(--text)", fontSize:14, fontFamily:"IBM Plex Sans Arabic,sans-serif", resize:"none", outline:"none", direction:"rtl", lineHeight:1.5, maxHeight:120 }}
            />
            <button onClick={() => send()} disabled={loading || (!input.trim() && !image)}
              style={{ width:44, height:44, background: loading || (!input.trim() && !image) ? "var(--surface)" : "linear-gradient(135deg,#f0a500,#e8850a)", border: loading || (!input.trim() && !image) ? "1px solid var(--border2)" : "none", borderRadius:10, cursor: loading || (!input.trim() && !image) ? "not-allowed":"pointer", color: loading || (!input.trim() && !image) ? "var(--text3)":"#000", fontSize:18, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontWeight:700 }}>↑</button>
          </div>
          <p style={{ color:"var(--text3)", fontSize:10.5, textAlign:"center", marginTop:10, fontFamily:"monospace", direction:"rtl" }}>
            Enter للإرسال · Shift+Enter لسطر جديد · يمكنك إرسال صورة الوحدة أو كود الخطأ
          </p>
        </div>
      </div>

      <style>{`
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes dot { 0%,60%,100%{opacity:0.2;transform:scale(0.8)} 30%{opacity:1;transform:scale(1.2)} }
        strong { color: #f0a500 !important; }
        textarea { scrollbar-width: none; }
        textarea::-webkit-scrollbar { display:none; }
      `}</style>
    </div>
  );
}

export default function Home() {
  const [password, setPassword] = useState(null);
  return (
    <>
      <Head>
        <title>نظام تشخيص التكييف الاحترافي</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      {password ? <App password={password} /> : <LoginScreen onLogin={setPassword} />}
    </>
  );
}
