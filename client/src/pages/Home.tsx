import { useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";
import { calculateEstimate, contactInputSchema, predictionInputSchema, type PredictionInput, wasteCategories } from "@shared/waste";
import { ArrowDown, ArrowRight, ArrowUpRight, BarChart3, Check, ChevronDown, CircleDollarSign, Compass, Leaf, Menu, Recycle, Search, ShieldCheck, Sparkles, Sprout, Upload, Waves, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const initialInput: PredictionInput = { category: "Plastic", quantityKg: 120, purity: 82, zone: "Regional", frequency: "Weekly" };
const currency = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const COLORS = ["#ff7a1a", "#ffad42", "#df5a24", "#ffc46b", "#bb4a1a"];
const pathwayIcon = { Recycling: Recycle, Composting: Sprout, "Reusable Raw Materials": Waves };
type SavedPrediction = PredictionInput & { id: string; createdAt: Date | string; marketValue: number; processingCost: number; transportCost: number; revenue: number; profit: number; pathway: string };
function getSessionRows(): SavedPrediction[] { try { return JSON.parse(sessionStorage.getItem("wastepro-session") || "[]"); } catch { return []; } }

async function estimatePhotoPurity(file: File): Promise<number> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 48;
    canvas.height = 48;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return 70;
    context.drawImage(bitmap, 0, 0, 48, 48);
    const pixels = context.getImageData(0, 0, 48, 48).data;
    const buckets = new Map<number, number>();
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 32) continue;
      const bucket = ((pixels[i] >> 5) << 6) | ((pixels[i + 1] >> 5) << 3) | (pixels[i + 2] >> 5);
      buckets.set(bucket, (buckets.get(bucket) ?? 0) + 1);
    }
    const sampleCount = [...buckets.values()].reduce((sum, value) => sum + value, 0);
    if (!sampleCount) return 70;
    const dominantShare = Math.max(...buckets.values()) / sampleCount;
    return Math.round(Math.max(45, Math.min(95, 45 + (dominantShare - 0.03) * 85)));
  } finally {
    bitmap.close();
  }
}

export default function Home() {
  const [input, setInput] = useState(initialInput);
  const [image, setImage] = useState<string | null>(null);
  const [puritySource, setPuritySource] = useState<"default" | "photo" | "manual">("default");
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [sessionRows, setSessionRows] = useState<SavedPrediction[]>(getSessionRows);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [sort, setSort] = useState("Newest first");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [contactState, setContactState] = useState("");
  const [contactError, setContactError] = useState("");
  const [contactForm, setContactForm] = useState({ name: "", email: "", subject: "", message: "" });
  const utils = trpc.useUtils();
  const historyQuery = trpc.waste.history.useQuery(undefined, { retry: false });
  const predictMutation = trpc.waste.predict.useMutation();
  const contactMutation = trpc.waste.contact.useMutation();
  const estimate = useMemo(() => calculateEstimate(input), [input]);
  const dbRows = (historyQuery.data ?? []) as SavedPrediction[];
  const rows = useMemo(() => [...sessionRows, ...dbRows.filter(r => !sessionRows.some(s => s.id === r.id))], [sessionRows, dbRows]);
  const visibleRows = useMemo(() => {
    const filtered = rows.filter(row => (categoryFilter === "All categories" || row.category === categoryFilter) && `${row.category} ${row.pathway} ${row.id}`.toLowerCase().includes(query.toLowerCase()));
    return filtered.sort((a,b) => sort === "Highest profit" ? b.profit-a.profit : sort === "Largest quantity" ? b.quantityKg-a.quantityKg : new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
  }, [rows, categoryFilter, query, sort]);
  const totals = rows.reduce((acc, row) => ({ kg: acc.kg + row.quantityKg, profit: acc.profit + row.profit }), { kg: 0, profit: 0 });
  const profitData = wasteCategories.map(category => ({ category, profit: Math.round(rows.filter(r => r.category === category).reduce((s,r) => s + r.profit, 0)) }));
  const pathData = ["Recycling", "Composting", "Reusable Raw Materials"].map(name => ({ name, value: rows.filter(r => r.pathway === name).length }));
  const predictionError = predictMutation.error?.message;

  function setField<K extends keyof PredictionInput>(key: K, value: PredictionInput[K]) { setInput(old => ({ ...old, [key]: value })); if (key === "purity") setPuritySource("manual"); setFormError(""); }
  async function submitPrediction(event: React.FormEvent) {
    event.preventDefault(); setFormError(""); setNotice("");
    const parsed = predictionInputSchema.safeParse(input);
    if (!parsed.success) { setFormError(parsed.error.issues[0]?.message ?? "Check the form values."); return; }
    try {
      const saved = await predictMutation.mutateAsync(input) as SavedPrediction;
      setNotice("Estimate calculated and saved to shared prediction history.");
      await utils.waste.history.invalidate();
      document.getElementById("estimate-result")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      void saved;
    } catch (error) { console.error("DB ERROR:", error);
      const local: SavedPrediction = { id: `LOCAL-${Date.now().toString(36).toUpperCase()}`, createdAt: new Date(), ...input, ...estimate };
      const next = [local, ...getSessionRows()];
      sessionStorage.setItem("wastepro-session", JSON.stringify(next)); setSessionRows(next);
      setNotice("Demo estimate ready. Database storage is unavailable; this result is saved in this browser session only.");
    }
  }
  async function onImage(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) { setFormError("Choose an image under 5 MB (JPG, PNG, WebP)."); return; }
    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result));
    reader.onerror = () => setFormError("We couldn't read that image. Please choose another file.");
    reader.readAsDataURL(file);
    setAnalyzingImage(true);
    setFormError("");
    try {
      const purity = await estimatePhotoPurity(file);
      setInput(old => ({ ...old, purity }));
      setPuritySource("photo");
    } catch {
      setInput(old => ({ ...old, purity: 70 }));
      setPuritySource("photo");
    } finally {
      setAnalyzingImage(false);
    }
  }
  async function submitContact(event: React.FormEvent) {
    event.preventDefault(); setContactError(""); setContactState("");
    const parsed = contactInputSchema.safeParse(contactForm);
    if (!parsed.success) { setContactError(parsed.error.issues[0]?.message ?? "Please check your details."); return; }
    try { await contactMutation.mutateAsync(parsed.data); setContactState("Your message has been securely stored. Thank you for reaching out."); setContactForm({ name: "", email: "", subject: "", message: "" }); }
    catch { setContactError(contactMutation.error?.message ?? "We couldn't store your message. Please try again shortly."); }
  }
  const navItems = [["Platform", "#platform"], ["Insights", "#insights"], ["Pathways", "#pathways"], ["About", "#about"]];

  return <div className="site-shell">
    <header className="topbar"><a className="brand" href="#home" aria-label="WastePro home"><span className="brand-mark"><Recycle size={21}/><i/></span><span>WASTE<span className="brand-light">PRO</span><small>AI · CIRCULAR VALUE</small></span></a>
      <nav className={mobileOpen ? "nav-links open" : "nav-links"}>{navItems.map(([label, href]) => <a key={label} onClick={() => setMobileOpen(false)} href={href}>{label}</a>)}<a href="/login" onClick={() => setMobileOpen(false)} className="nav-login">Sign in</a><a href="#contact" onClick={() => setMobileOpen(false)} className="nav-cta">Let’s talk <ArrowUpRight size={15}/></a></nav>
      <button className="mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle navigation">{mobileOpen ? <X/> : <Menu/>}</button>
    </header>
    <main>
      <section className="hero section-wrap" id="home"><div className="hero-copy"><div className="eyebrow"><span className="pulse-dot"/> INTELLIGENCE FOR A CIRCULAR WORLD</div><h1>TURN WASTE<br/>INTO <em>WEALTH</em><br/><span>WITH AI.</span></h1><p className="hero-subtitle">Transforming waste into valuable resources through Artificial Intelligence and smart profit prediction.</p><div className="hero-actions"><a className="button button-lime" href="#platform">Get started <ArrowRight size={16}/></a><a className="button button-ghost" href="#about">Explore more <ArrowDown size={15}/></a></div><div className="hero-foot"><span><ShieldCheck size={15}/> Transparent estimates, always</span><span>01 — 05 <i className="tiny-line"/> MATERIAL STREAMS</span></div></div>
        <div className="earth-stage" aria-label="Interactive orbital Earth illustration"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit orbit-three"/><div className="earth-halo"/><div className="earth"><div className="earth-grid"/><span className="land land-a"/><span className="land land-b"/><span className="land land-c"/><span className="earth-shine"/></div><div className="satellite satellite-a"><Recycle size={18}/></div><div className="satellite satellite-b"><span>♻</span></div><div className="float-label label-a"><span>RECOVERY INDEX</span><strong>↑ 84.6%</strong></div><div className="float-label label-b"><span>VALUE IN MOTION</span><strong>₹ 2.4M <i>↗</i></strong></div><div className="coordinate">18° 31' N &nbsp; 73° 51' E</div><div className="material-tag tag-plastic"><span>◌</span> POLYMER</div><div className="material-tag tag-metal">◇ METAL</div><div className="material-tag tag-leaf">✦ ORGANIC</div></div>
        <div className="hero-index"><strong>01</strong><span>PLANET<br/>FIRST</span></div></section>
      <section className="ticker"><div><span>♻</span> WASTE TODAY, WEALTH TOMORROW <i/> MAKE CIRCULARITY COUNT <i/> WASTE TODAY, WEALTH TOMORROW <i/> MAKE CIRCULARITY COUNT <i/></div></section>
      <section className="section-wrap platform-section" id="platform"><div className="section-heading"><div><div className="eyebrow">01 / THE PROFIT ENGINE</div><h2>See the value hiding<br/>in your next <em>pickup.</em></h2></div><p>A clear estimate. A smarter recovery route. Adjust your inputs and see the economics change in real time.</p></div>
        <div className="engine-grid"><form className="glass-panel prediction-form" onSubmit={submitPrediction}><div className="panel-kicker"><span>INPUT PARAMETERS</span><span className="live-pill"><i/> LIVE MODEL</span></div><h3>Material profile</h3><p className="muted">Set your waste stream details to build an estimate.</p>
          <label>Waste category<select value={input.category} onChange={e => setField("category", e.target.value as PredictionInput["category"])}>{wasteCategories.map(v => <option key={v} value={v}>{v} waste</option>)}</select></label>
          <div className="field-row"><label>Quantity <small>KG</small><input type="number" min="1" max="100000" value={input.quantityKg} onChange={e => setField("quantityKg", Number(e.target.value))}/></label><label>Purity <small>{analyzingImage ? "ANALYZING PHOTO…" : `${input.purity}% · ${puritySource === "photo" ? "PHOTO ESTIMATE" : puritySource === "manual" ? "MANUAL" : "DEFAULT"}`}</small><input aria-label={`Purity ${input.purity} percent${puritySource === "photo" ? ", estimated from uploaded photo" : ""}`} type="range" min="10" max="100" value={input.purity} onChange={e => setField("purity", Number(e.target.value))}/></label></div>
          <div className="field-row"><label>Transport zone<select value={input.zone} onChange={e => setField("zone", e.target.value as PredictionInput["zone"])}><option>Local</option><option>Regional</option><option>Extended</option></select></label><label>Collection cadence<select value={input.frequency} onChange={e => setField("frequency", e.target.value as PredictionInput["frequency"])}><option>One-time</option><option>Weekly</option><option>Daily</option></select></label></div>
          <label className="upload-area"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => onImage(e.target.files?.[0])}/>{image ? <img className="upload-preview" src={image} alt="Waste sample preview"/> : <span className="upload-icon"><Upload size={16}/></span>}<span><strong>{image ? "Image preview ready" : "Upload waste image"}</strong><small>{image ? `Purity auto-estimated at ${input.purity}% · visual demo only` : "JPG, PNG, WebP · max 5 MB"}</small></span><span className="upload-choose">{image ? "Change" : "Browse"}</span></label>
          {puritySource === "photo" && <p className="photo-purity-note" role="status">Purity auto-filled from image color consistency as a demo heuristic—not an AI contamination test. Adjust the slider if needed.</p>}
          {formError && <p className="form-error" role="alert">{formError}</p>}<button className="button button-lime predict-button" disabled={predictMutation.isPending}>{predictMutation.isPending ? "SAVING ESTIMATE…" : "PREDICT PROFIT"}<ArrowRight size={16}/></button><p className="fine-print"><Sparkles size={13}/> Demo estimate · indicative INR reference rates · not a live AI classification</p></form>
          <div className="result-column" id="estimate-result"><div className="result-card"><div className="result-top"><div><div className="panel-kicker">DEMO PREDICTION <span className="demo-badge">NO MODEL CONNECTED</span></div><h3>{input.category} recovery outlook</h3></div><span className="result-icon"><CircleDollarSign size={23}/></span></div><div className="profit-value">{currency(estimate.profit)}<small>EST. NET PROFIT</small></div><div className="profit-meter"><span style={{width:`${Math.min(100, Math.max(8, (estimate.profit / Math.max(1, estimate.revenue))*100))}%`}}/></div><div className="result-lines"><div><span>Estimated market value</span><b>{currency(estimate.marketValue)}</b></div><div><span>Processing cost</span><b>− {currency(estimate.processingCost)}</b></div><div><span>Transportation cost</span><b>− {currency(estimate.transportCost)}</b></div><div className="total-line"><span>Estimated revenue</span><b>{currency(estimate.revenue)}</b></div></div><div className="pathway-recommend"><div className="path-icon"><Leaf size={16}/></div><div><small>RECOMMENDED RECOVERY PATHWAY</small><strong>{estimate.pathway}</strong></div><ArrowUpRight size={18}/></div>{notice && <p className="notice" role="status">{notice}</p>}{predictionError && !notice && <p className="form-error" role="alert">{predictionError}</p>}</div>
            <div className="assumption-note"><span>ⓘ</span><p><strong>How we estimate</strong> Indicative market rates per kg × recovery yield adjusted for cleanliness, less processing and zone/cadence-based transport. INR reference assumptions; not a buyer quote.</p></div></div></div>
      </section>
      <section className="insights-section" id="insights"><div className="section-wrap"><div className="section-heading dashboard-heading"><div><div className="eyebrow">02 / CIRCULARITY, MEASURED</div><h2>Small inputs.<br/><em>Compound impact.</em></h2></div><div className="data-status"><span className="pulse-dot"/> {historyQuery.isError ? "SESSION VIEW · DB UNAVAILABLE" : "LIVE PROJECT HISTORY"}<br/><small>{rows.length ? "Metrics from saved estimates" : "Metrics update as estimates are saved"}</small></div></div>
        <div className="metric-grid"><Metric label="Waste entries" value={rows.length.toString().padStart(2,"0")} icon={<BarChart3/>} foot="TOTAL PREDICTIONS"/><Metric label="Waste diverted" value={`${totals.kg.toLocaleString()} kg`} icon={<Recycle/>} foot="ESTIMATED MATERIAL"/><Metric label="Predicted profit" value={currency(totals.profit)} icon={<CircleDollarSign/>} foot="AGGREGATE ESTIMATE"/><Metric label="Recovery pathways" value={new Set(rows.map(r=>r.pathway)).size.toString().padStart(2,"0")} icon={<Compass/>} foot="PATHS IN USE"/></div>
        <div className="chart-grid"><div className="chart-card"><div className="chart-title"><div><span>01 — CATEGORY PERFORMANCE</span><h3>Profit by material</h3></div><span className="chart-unit">INR · DEMO</span></div><div className="chart-box"><ResponsiveContainer width="100%" height="100%"><BarChart data={profitData} margin={{top:10,right:8,bottom:0,left:-18}}><CartesianGrid strokeDasharray="3 4" stroke="#27322e" vertical={false}/><XAxis dataKey="category" tick={{fill:"#8e9992",fontSize:11}} axisLine={false} tickLine={false}/><YAxis tick={{fill:"#78847c",fontSize:10}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:"#14201b",border:"1px solid #2b3e33",borderRadius:10,color:"#f3f5ee"}} formatter={(v) => [currency(Number(v)), "Profit"]}/><Bar dataKey="profit" radius={[5,5,0,0]}>{profitData.map((entry, index) => <Cell key={entry.category} fill={COLORS[index]}/>)}</Bar></BarChart></ResponsiveContainer></div><div className="chart-footer"><span>Material stream</span><span>Estimated net profit</span></div></div>
          <div className="chart-card pathway-chart"><div className="chart-title"><div><span>02 — RECOVERY MIX</span><h3>Pathways in motion</h3></div><span className="chart-unit">{rows.length} TOTAL</span></div><div className="donut-wrap"><ResponsiveContainer width="58%" height="100%"><PieChart><Pie data={pathData} dataKey="value" nameKey="name" innerRadius={54} outerRadius={76} paddingAngle={4} stroke="none">{pathData.map((entry,index)=><Cell key={entry.name} fill={COLORS[index]}/>)}</Pie><Tooltip contentStyle={{background:"#14201b",border:"1px solid #2b3e33",borderRadius:10,color:"#f3f5ee"}}/></PieChart></ResponsiveContainer><div className="donut-center"><strong>{rows.length}</strong><small>ENTRIES</small></div><div className="legend">{pathData.map((p,i)=><div key={p.name}><i style={{background:COLORS[i]}}/><span>{p.name}</span><b>{p.value}</b></div>)}</div></div><p className="chart-foot-note">Distribution updates with saved estimates.</p></div></div>
        <div className="history-panel"><div className="history-heading"><div><div className="panel-kicker">03 — SAVED ESTIMATES</div><h3>Prediction history <span>{rows.length.toString().padStart(2,"0")}</span></h3></div><div className="history-controls"><div className="searchbox"><Search size={15}/><input aria-label="Search predictions" placeholder="Search history" value={query} onChange={e=>setQuery(e.target.value)}/></div><select aria-label="Filter category" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option>All categories</option>{wasteCategories.map(c=><option key={c}>{c}</option>)}</select><select aria-label="Sort history" value={sort} onChange={e=>setSort(e.target.value)}><option>Newest first</option><option>Highest profit</option><option>Largest quantity</option></select></div></div>
          {historyQuery.isError && <div className="persistence-note">Database history is not available in this environment. New calculations remain visible in this browser session. Configure and migrate the managed database to enable shared history.</div>}
          <div className="table-scroll"><table><thead><tr><th>PREDICTION ID</th><th>DATE</th><th>MATERIAL</th><th>QUANTITY</th><th>EST. PROFIT</th><th>RECOVERY ROUTE</th><th/></tr></thead><tbody>{visibleRows.length ? visibleRows.slice(0,12).map(row=><tr key={row.id}><td className="mono">{row.id}</td><td>{new Date(row.createdAt).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</td><td><span className="material-cell"><i style={{background:COLORS[wasteCategories.indexOf(row.category)]}}/>{row.category}</span></td><td>{row.quantityKg.toLocaleString()} kg</td><td className="green-text">{currency(row.profit)}</td><td><span className="path-chip">{row.pathway}</span></td><td><ArrowUpRight size={14}/></td></tr>) : <tr><td colSpan={7} className="empty-state">{query || categoryFilter !== "All categories" ? "No estimates match your search." : "No predictions yet — run your first estimate above."}</td></tr>}</tbody></table></div></div></div></section>
      <section className="section-wrap pathways-section" id="pathways"><div className="section-heading"><div><div className="eyebrow">03 / MAKE THE NEXT THING POSSIBLE</div><h2>Three routes.<br/><em>One better loop.</em></h2></div><p>Waste is not an endpoint. The best recovery route keeps the most value and resources moving forward.</p></div><div className="pathway-cards">{[{title:"Recycling",num:"01",desc:"Recover clean streams and return their materials to manufacturing.",icon:<Recycle/>},{title:"Composting",num:"02",desc:"Turn organic discards into nutrient-rich soil and a healthier growing cycle.",icon:<Sprout/>},{title:"Reusable raw materials",num:"03",desc:"Keep durable inputs in circulation and reduce demand for virgin resources.",icon:<Waves/>}].map((p,i)=><article className="pathway-card" key={p.title}><div className="path-card-top"><span>{p.num} / RECOVERY ROUTE</span><span className="path-card-icon">{p.icon}</span></div><div className="path-graphic"><div className={`loop loop-${i}`}><span>WASTE</span><ArrowRight size={17}/><span>VALUE</span></div></div><h3>{p.title}</h3><p>{p.desc}</p><a href="#platform">Explore pathway <ArrowUpRight size={14}/></a></article>)}</div></section>
      <section className="about-section" id="about"><div className="section-wrap about-grid"><div><div className="eyebrow">04 / ABOUT WASTEPRO AI</div><h2>Better decisions<br/>start with <em>clarity.</em></h2><p className="about-lede">WastePro AI is a transparent waste-to-value decision platform for student innovators and circular-economy operators.</p><p className="about-body">The experience demonstrates how material streams can be classified, evaluated and matched to sustainable recovery routes. This prototype uses user-selected categories and transparent reference calculations—not a connected AI vision model. Image uploads are previews only. Real deployments should validate local buyer rates, logistics and quality conditions.</p><a href="#contact" className="button button-outline">Build a circular future <ArrowRight size={15}/></a></div><div className="about-orbit"><div className="about-ring ring-a"/><div className="about-ring ring-b"/><div className="about-center"><span>WP</span><small>CIRCULAR VALUE<br/>INTELLIGENCE</small></div><div className="orbit-note note-one"><i/><span>MATERIAL<br/>INTELLIGENCE</span></div><div className="orbit-note note-two"><i/><span>VALUE<br/>RECOVERY</span></div><div className="orbit-note note-three"><i/><span>PLANET<br/>IMPACT</span></div></div></div></section>
      <section className="contact-section section-wrap" id="contact"><div className="contact-intro"><div className="eyebrow">05 / START A CONVERSATION</div><h2>Let’s make<br/>waste <em>work.</em></h2><p>Have a question, project idea, or want to explore a circular economy solution? Leave a note.</p><div className="contact-coord">WASTEPRO AI <span>·</span> PLANET FIRST, ALWAYS</div></div><form className="contact-form" onSubmit={submitContact}><div className="field-row"><label>Your name<input required minLength={2} maxLength={100} value={contactForm.name} onChange={e=>setContactForm({...contactForm,name:e.target.value})} placeholder="Alex Morgan"/></label><label>Email address<input required type="email" maxLength={320} value={contactForm.email} onChange={e=>setContactForm({...contactForm,email:e.target.value})} placeholder="alex@example.com"/></label></div><label>Subject<input required minLength={3} maxLength={160} value={contactForm.subject} onChange={e=>setContactForm({...contactForm,subject:e.target.value})} placeholder="What’s on your mind?"/></label><label>Message<textarea required minLength={10} maxLength={3000} rows={4} value={contactForm.message} onChange={e=>setContactForm({...contactForm,message:e.target.value})} placeholder="Tell us a little about it…"/></label>{contactError && <p className="form-error" role="alert">{contactError}</p>}{contactState && <p className="notice" role="status">{contactState}</p>}<button disabled={contactMutation.isPending} className="button button-lime">{contactMutation.isPending ? "SENDING…" : "Send message"}<ArrowRight size={16}/></button><p className="fine-print">Your contact details are stored only to respond to your inquiry.</p></form></section>
    </main><footer className="footer"><a className="brand" href="#home"><span className="brand-mark"><Recycle size={19}/><i/></span><span>WASTE<span className="brand-light">PRO</span><small>AI · CIRCULAR VALUE</small></span></a><span>Waste today, wealth tomorrow.</span><div><a href="#platform">Platform</a><a href="#about">About</a><a href="#contact">Contact</a></div><small>© {new Date().getFullYear()} WASTEPRO AI · DEMO ESTIMATES ONLY</small></footer>
  </div>;
}
function Metric({label,value,icon,foot}:{label:string;value:string;icon:React.ReactNode;foot:string}) { return <article className="metric-card"><div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div><strong>{value}</strong><small><i/> {foot}</small></article>; }
