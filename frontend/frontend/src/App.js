import { useState, useRef, useCallback } from "react";

const API_URL = "http://127.0.0.1:8000";

const SEVERITY_CONFIG = {
  Critical : { color: "#dc2626", bg: "#fef2f2", border: "#fecaca", icon: "⚠️" },
  High     : { color: "#ea580c", bg: "#fff7ed", border: "#fed7aa", icon: "🔴" },
  Moderate : { color: "#d97706", bg: "#fffbeb", border: "#fde68a", icon: "🟡" },
  None     : { color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0", icon: "✅" },
};

const VARIETY_OPTIONS = [
  "ADT 36","ADT 43","ADT 45","ADT 53","CO 51",
  "TRY 1","TRY 3","CR 1009","IR 20","BPT 5204",
];

export default function App() {
  const [image, setImage]         = useState(null);
  const [preview, setPreview]     = useState(null);
  const [result, setResult]       = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState(null);
  const [variety, setVariety]     = useState("ADT 45");
  const [age, setAge]             = useState(60);
  const [dragging, setDragging]   = useState(false);
  const fileRef                   = useRef();

  const handleFile = useCallback((file) => {
    if (!file) return;
    if (!["image/jpeg","image/png","image/jpg"].includes(file.type)) {
      setError("Only JPG and PNG images are supported.");
      return;
    }
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setResult(null);
    setError(null);
  }, []);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async () => {
    if (!image) { setError("Please upload a leaf image first."); return; }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", image);
      fd.append("variety", variety);
      fd.append("age", age);
      const res  = await fetch(`${API_URL}/predict`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Prediction failed.");
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setImage(null); setPreview(null);
    setResult(null); setError(null);
  };

  const sev     = result ? SEVERITY_CONFIG[result.severity] || SEVERITY_CONFIG.Moderate : null;
  const topProbs= result
    ? Object.entries(result.all_probabilities).slice(0, 6)
    : [];

  return (
    <div style={styles.root}>
      {/* ── Background texture ── */}
      <div style={styles.bgPattern} />

      {/* ── Header ── */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div style={styles.logo}>
            <span style={styles.logoLeaf}>🌾</span>
            <div>
              <div style={styles.logoTitle}>PaddyGuard</div>
              <div style={styles.logoSub}>Tamil Nadu Disease Classifier</div>
            </div>
          </div>
          <div style={styles.headerBadge}>AI · EfficientNet-B4</div>
        </div>
      </header>

      <main style={styles.main}>
        {/* ── Hero ── */}
        <div style={styles.hero}>
          <h1 style={styles.heroTitle}>
            Detect Paddy Disease<br />
            <span style={styles.heroAccent}>Instantly & Accurately</span>
          </h1>
          <p style={styles.heroSub}>
            Upload a leaf photo — our AI identifies disease, severity,<br />
            and recommends TNAU-approved treatments.
          </p>
        </div>

        {/* ── Main card ── */}
        <div style={styles.card}>

          {/* Left panel */}
          <div style={styles.leftPanel}>
            <div style={styles.sectionLabel}>UPLOAD LEAF IMAGE</div>

            {/* Drop zone */}
            <div
              style={{
                ...styles.dropZone,
                ...(dragging ? styles.dropZoneActive : {}),
                ...(preview  ? styles.dropZoneHasImg : {}),
              }}
              onClick={() => !preview && fileRef.current.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              {preview ? (
                <div style={styles.previewWrap}>
                  <img src={preview} alt="leaf" style={styles.previewImg} />
                  <button style={styles.removeBtn} onClick={(e) => { e.stopPropagation(); reset(); }}>✕</button>
                </div>
              ) : (
                <div style={styles.dropContent}>
                  <div style={styles.dropIcon}>📷</div>
                  <div style={styles.dropTitle}>Drop your image here</div>
                  <div style={styles.dropSub}>or click to browse · JPG, PNG</div>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display:"none" }}
              onChange={(e) => handleFile(e.target.files[0])} />

            {/* Metadata */}
            <div style={styles.metaRow}>
              <div style={styles.metaField}>
                <label style={styles.metaLabel}>VARIETY</label>
                <select style={styles.select} value={variety} onChange={e => setVariety(e.target.value)}>
                  {VARIETY_OPTIONS.map(v => <option key={v}>{v}</option>)}
                </select>
              </div>
              <div style={styles.metaField}>
                <label style={styles.metaLabel}>CROP AGE (days)</label>
                <div style={styles.ageRow}>
                  <input
                    type="range" min="10" max="120" value={age}
                    onChange={e => setAge(Number(e.target.value))}
                    style={styles.slider}
                  />
                  <span style={styles.ageVal}>{age}d</span>
                </div>
              </div>
            </div>

            {/* Analyse button */}
            <button
              style={{ ...styles.analyzeBtn, ...(loading ? styles.analyzeBtnLoading : {}) }}
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading
                ? <><span style={styles.spinner} />Analysing…</>
                : <><span>🔍</span> Analyse Disease</>
              }
            </button>

            {error && (
              <div style={styles.errorBox}>
                <span>⚠️</span> {error}
              </div>
            )}
          </div>

          {/* Right panel — results */}
          <div style={styles.rightPanel}>
            {!result && !loading && (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>🌿</div>
                <div style={styles.emptyTitle}>Results will appear here</div>
                <div style={styles.emptySub}>Upload a paddy leaf image and click Analyse</div>
              </div>
            )}

            {loading && (
              <div style={styles.emptyState}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>🔬</div>
                <div style={styles.emptyTitle}>Analysing your image…</div>
                <div style={styles.emptySub}>EfficientNet-B4 is processing</div>
                <div style={styles.loadingBar}>
                  <div style={styles.loadingFill} />
                </div>
              </div>
            )}

            {result && (
              <div style={styles.results}>

                {/* Disease header */}
                <div style={{ ...styles.diseaseCard, background: sev.bg, borderColor: sev.border }}>
                  <div style={styles.diseaseTop}>
                    <div>
                      <div style={styles.diseaseLabel}>DETECTED DISEASE</div>
                      <div style={styles.diseaseName}>
                        {result.predicted_disease.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}
                      </div>
                      <div style={styles.diseaseTamil}>{result.tamil_name}</div>
                    </div>
                    <div style={{ ...styles.severityBadge, background: sev.color }}>
                      {sev.icon} {result.severity}
                    </div>
                  </div>

                  {/* Confidence bar */}
                  <div style={styles.confSection}>
                    <div style={styles.confLabelRow}>
                      <span style={styles.confLabel}>Confidence</span>
                      <span style={{ ...styles.confPct, color: sev.color }}>{result.confidence_pct}%</span>
                    </div>
                    <div style={styles.confTrack}>
                      <div style={{
                        ...styles.confFill,
                        width: `${result.confidence_pct}%`,
                        background: sev.color,
                      }} />
                    </div>
                  </div>
                </div>

                {/* Metrics row */}
                <div style={styles.metricsRow}>
                  <div style={styles.metricBox}>
                    <div style={styles.metricVal}>{result.confidence_pct}%</div>
                    <div style={styles.metricKey}>Confidence</div>
                  </div>
                  <div style={styles.metricBox}>
                    <div style={{ ...styles.metricVal, color: sev.color }}>{result.severity}</div>
                    <div style={styles.metricKey}>Severity</div>
                  </div>
                  <div style={styles.metricBox}>
                    <div style={styles.metricVal}>{result.input_metadata.variety}</div>
                    <div style={styles.metricKey}>Variety</div>
                  </div>
                  <div style={styles.metricBox}>
                    <div style={styles.metricVal}>{result.input_metadata.age_days}d</div>
                    <div style={styles.metricKey}>Crop Age</div>
                  </div>
                </div>

                {/* Treatments */}
                <div style={styles.section}>
                  <div style={styles.sectionLabel}>💊 RECOMMENDED TREATMENTS</div>
                  <div style={styles.treatmentList}>
                    {result.treatments.map((t, i) => (
                      <div key={i} style={styles.treatmentItem}>
                        <div style={styles.treatmentDot} />
                        <span>{t}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Probabilities */}
                <div style={styles.section}>
                  <div style={styles.sectionLabel}>📊 TOP PREDICTIONS</div>
                  <div style={styles.probList}>
                    {topProbs.map(([cls, prob], i) => (
                      <div key={cls} style={styles.probRow}>
                        <div style={styles.probLabel}>
                          <span style={{ ...styles.probRank, opacity: i === 0 ? 1 : 0.4 }}>#{i+1}</span>
                          {cls.replace(/_/g," ")}
                        </div>
                        <div style={styles.probBarWrap}>
                          <div style={{
                            ...styles.probBar,
                            width: `${Math.max(prob, 0.5)}%`,
                            background: i === 0 ? "#2d6a4f" : "#b7e4c7",
                          }} />
                        </div>
                        <span style={{ ...styles.probPct, fontWeight: i === 0 ? 700 : 400 }}>
                          {prob}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* TNAU note */}
                <div style={styles.tnauNote}>
                  <span style={styles.tnauIcon}>ℹ️</span>
                  <span>Confirm diagnosis with your local Agricultural Extension Officer before applying treatments.</span>
                </div>

              </div>
            )}
          </div>
        </div>
      </main>

      {/* ── Footer ── */}
      <footer style={styles.footer}>
        <span>PaddyGuard · Tamil Nadu · EfficientNet-B4 + Metadata Fusion</span>
        <span style={styles.footerDot}>·</span>
        <span>TNAU Crop Protection Guidelines</span>
      </footer>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f5f5f0; }
        @keyframes loadFill { from { width: 0% } to { width: 75% } }
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .result-animate { animation: fadeUp 0.4s ease forwards; }
      `}</style>
    </div>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────
const styles = {
  root: {
    minHeight    : "100vh",
    fontFamily   : "'DM Sans', sans-serif",
    background   : "#f5f5f0",
    position     : "relative",
    overflowX    : "hidden",
  },
  bgPattern: {
    position     : "fixed",
    inset        : 0,
    backgroundImage: "radial-gradient(circle at 20% 20%, #d8f3dc33 0%, transparent 50%), radial-gradient(circle at 80% 80%, #b7e4c733 0%, transparent 50%)",
    pointerEvents: "none",
    zIndex       : 0,
  },

  // Header
  header: {
    position     : "relative",
    zIndex       : 10,
    background   : "#1b4332",
    borderBottom : "3px solid #2d6a4f",
  },
  headerInner: {
    maxWidth     : 1100,
    margin       : "0 auto",
    padding      : "16px 32px",
    display      : "flex",
    alignItems   : "center",
    justifyContent: "space-between",
  },
  logo: {
    display      : "flex",
    alignItems   : "center",
    gap          : 14,
  },
  logoLeaf: {
    fontSize     : 32,
    lineHeight   : 1,
  },
  logoTitle: {
    fontFamily   : "'Playfair Display', serif",
    fontSize     : 22,
    fontWeight   : 700,
    color        : "#d8f3dc",
    letterSpacing: "-0.3px",
  },
  logoSub: {
    fontSize     : 11,
    color        : "#74c69d",
    letterSpacing: "0.08em",
    marginTop    : 1,
  },
  headerBadge: {
    background   : "#2d6a4f",
    color        : "#95d5b2",
    fontSize     : 11,
    fontWeight   : 600,
    padding      : "5px 14px",
    borderRadius : 20,
    letterSpacing: "0.06em",
  },

  // Main
  main: {
    position     : "relative",
    zIndex       : 1,
    maxWidth     : 1100,
    margin       : "0 auto",
    padding      : "48px 24px 80px",
  },

  // Hero
  hero: {
    textAlign    : "center",
    marginBottom : 48,
  },
  heroTitle: {
    fontFamily   : "'Playfair Display', serif",
    fontSize     : 42,
    fontWeight   : 700,
    color        : "#1b4332",
    lineHeight   : 1.2,
    marginBottom : 16,
    letterSpacing: "-0.5px",
  },
  heroAccent: {
    color        : "#2d6a4f",
    position     : "relative",
  },
  heroSub: {
    fontSize     : 16,
    color        : "#5c7a6a",
    lineHeight   : 1.7,
  },

  // Card
  card: {
    background   : "#ffffff",
    borderRadius : 24,
    boxShadow    : "0 4px 6px -1px rgba(0,0,0,0.07), 0 20px 60px -10px rgba(27,67,50,0.12)",
    display      : "grid",
    gridTemplateColumns: "1fr 1.3fr",
    overflow     : "hidden",
    border       : "1px solid #e8f5e9",
  },

  // Left panel
  leftPanel: {
    padding      : 36,
    borderRight  : "1px solid #f0f7f0",
    display      : "flex",
    flexDirection: "column",
    gap          : 20,
  },
  sectionLabel: {
    fontSize     : 11,
    fontWeight   : 700,
    color        : "#74c69d",
    letterSpacing: "0.12em",
  },

  // Drop zone
  dropZone: {
    border       : "2px dashed #b7e4c7",
    borderRadius : 16,
    cursor       : "pointer",
    transition   : "all 0.2s ease",
    background   : "#f9fdf9",
    minHeight    : 200,
    display      : "flex",
    alignItems   : "center",
    justifyContent: "center",
    overflow     : "hidden",
  },
  dropZoneActive: {
    borderColor  : "#2d6a4f",
    background   : "#f0fdf4",
  },
  dropZoneHasImg: {
    border       : "2px solid #b7e4c7",
    cursor       : "default",
    background   : "#000",
  },
  dropContent: {
    textAlign    : "center",
    padding      : 24,
  },
  dropIcon: {
    fontSize     : 40,
    marginBottom : 10,
  },
  dropTitle: {
    fontSize     : 15,
    fontWeight   : 600,
    color        : "#2d6a4f",
    marginBottom : 4,
  },
  dropSub: {
    fontSize     : 13,
    color        : "#9eb8a8",
  },
  previewWrap: {
    position     : "relative",
    width        : "100%",
    height       : 200,
  },
  previewImg: {
    width        : "100%",
    height       : "100%",
    objectFit    : "cover",
  },
  removeBtn: {
    position     : "absolute",
    top          : 10,
    right        : 10,
    background   : "rgba(0,0,0,0.55)",
    color        : "#fff",
    border       : "none",
    borderRadius : "50%",
    width        : 28,
    height       : 28,
    cursor       : "pointer",
    fontSize     : 13,
    display      : "flex",
    alignItems   : "center",
    justifyContent: "center",
  },

  // Metadata
  metaRow: {
    display      : "flex",
    gap          : 16,
  },
  metaField: {
    flex         : 1,
    display      : "flex",
    flexDirection: "column",
    gap          : 6,
  },
  metaLabel: {
    fontSize     : 10,
    fontWeight   : 700,
    color        : "#9eb8a8",
    letterSpacing: "0.1em",
  },
  select: {
    padding      : "9px 12px",
    border       : "1.5px solid #d1e8d8",
    borderRadius : 10,
    fontSize     : 13,
    color        : "#1b4332",
    background   : "#f9fdf9",
    outline      : "none",
    cursor       : "pointer",
    fontFamily   : "'DM Sans', sans-serif",
  },
  ageRow: {
    display      : "flex",
    alignItems   : "center",
    gap          : 10,
  },
  slider: {
    flex         : 1,
    accentColor  : "#2d6a4f",
    cursor       : "pointer",
  },
  ageVal: {
    fontSize     : 14,
    fontWeight   : 700,
    color        : "#2d6a4f",
    minWidth     : 32,
    textAlign    : "right",
  },

  // Analyse button
  analyzeBtn: {
    padding      : "14px 24px",
    background   : "#1b4332",
    color        : "#d8f3dc",
    border       : "none",
    borderRadius : 12,
    fontSize     : 15,
    fontWeight   : 600,
    cursor       : "pointer",
    display      : "flex",
    alignItems   : "center",
    justifyContent: "center",
    gap          : 8,
    transition   : "all 0.2s ease",
    fontFamily   : "'DM Sans', sans-serif",
    letterSpacing: "0.01em",
  },
  analyzeBtnLoading: {
    background   : "#2d6a4f",
    cursor       : "not-allowed",
  },
  spinner: {
    display      : "inline-block",
    width        : 16,
    height       : 16,
    border       : "2px solid #74c69d",
    borderTopColor: "#d8f3dc",
    borderRadius : "50%",
    animation    : "spin 0.7s linear infinite",
  },
  errorBox: {
    background   : "#fef2f2",
    border       : "1px solid #fecaca",
    borderRadius : 10,
    padding      : "10px 14px",
    fontSize     : 13,
    color        : "#dc2626",
    display      : "flex",
    gap          : 8,
    alignItems   : "center",
  },

  // Right panel
  rightPanel: {
    padding      : 36,
    background   : "#fcfffe",
  },
  emptyState: {
    height       : "100%",
    minHeight    : 400,
    display      : "flex",
    flexDirection: "column",
    alignItems   : "center",
    justifyContent: "center",
    textAlign    : "center",
    gap          : 8,
  },
  emptyIcon: {
    fontSize     : 52,
    marginBottom : 8,
    opacity      : 0.6,
  },
  emptyTitle: {
    fontSize     : 17,
    fontWeight   : 600,
    color        : "#2d6a4f",
  },
  emptySub: {
    fontSize     : 13,
    color        : "#9eb8a8",
  },
  loadingBar: {
    width        : 200,
    height       : 4,
    background   : "#e8f5e9",
    borderRadius : 4,
    overflow     : "hidden",
    marginTop    : 20,
  },
  loadingFill: {
    height       : "100%",
    background   : "#2d6a4f",
    borderRadius : 4,
    animation    : "loadFill 2s ease-in-out infinite alternate",
  },

  // Results
  results: {
    display      : "flex",
    flexDirection: "column",
    gap          : 20,
    animation    : "fadeUp 0.4s ease forwards",
  },

  // Disease card
  diseaseCard: {
    borderRadius : 16,
    padding      : "20px 22px",
    border       : "1.5px solid",
  },
  diseaseTop: {
    display      : "flex",
    justifyContent: "space-between",
    alignItems   : "flex-start",
    marginBottom : 16,
    gap          : 12,
  },
  diseaseLabel: {
    fontSize     : 10,
    fontWeight   : 700,
    letterSpacing: "0.12em",
    color        : "#9eb8a8",
    marginBottom : 4,
  },
  diseaseName: {
    fontFamily   : "'Playfair Display', serif",
    fontSize     : 20,
    fontWeight   : 700,
    color        : "#1b4332",
    lineHeight   : 1.2,
    marginBottom : 3,
  },
  diseaseTamil: {
    fontSize     : 13,
    color        : "#5c7a6a",
  },
  severityBadge: {
    color        : "#fff",
    fontSize     : 12,
    fontWeight   : 700,
    padding      : "6px 14px",
    borderRadius : 20,
    whiteSpace   : "nowrap",
    letterSpacing: "0.03em",
  },

  // Confidence
  confSection: {},
  confLabelRow: {
    display      : "flex",
    justifyContent: "space-between",
    marginBottom : 6,
  },
  confLabel: {
    fontSize     : 12,
    color        : "#5c7a6a",
    fontWeight   : 500,
  },
  confPct: {
    fontSize     : 13,
    fontWeight   : 700,
  },
  confTrack: {
    height       : 7,
    background   : "#e8f5e9",
    borderRadius : 4,
    overflow     : "hidden",
  },
  confFill: {
    height       : "100%",
    borderRadius : 4,
    transition   : "width 1s ease",
  },

  // Metrics row
  metricsRow: {
    display      : "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap          : 10,
  },
  metricBox: {
    background   : "#f0fdf4",
    borderRadius : 12,
    padding      : "12px 10px",
    textAlign    : "center",
    border       : "1px solid #d1fae5",
  },
  metricVal: {
    fontSize     : 15,
    fontWeight   : 700,
    color        : "#1b4332",
    marginBottom : 3,
    overflow     : "hidden",
    textOverflow : "ellipsis",
    whiteSpace   : "nowrap",
  },
  metricKey: {
    fontSize     : 10,
    color        : "#74c69d",
    fontWeight   : 600,
    letterSpacing: "0.08em",
  },

  // Section
  section: {
    display      : "flex",
    flexDirection: "column",
    gap          : 10,
  },

  // Treatments
  treatmentList: {
    display      : "flex",
    flexDirection: "column",
    gap          : 8,
  },
  treatmentItem: {
    display      : "flex",
    alignItems   : "flex-start",
    gap          : 10,
    fontSize     : 13,
    color        : "#374151",
    lineHeight   : 1.5,
  },
  treatmentDot: {
    width        : 7,
    height       : 7,
    borderRadius : "50%",
    background   : "#2d6a4f",
    marginTop    : 5,
    flexShrink   : 0,
  },

  // Probabilities
  probList: {
    display      : "flex",
    flexDirection: "column",
    gap          : 8,
  },
  probRow: {
    display      : "flex",
    alignItems   : "center",
    gap          : 10,
  },
  probLabel: {
    fontSize     : 12,
    color        : "#374151",
    width        : 175,
    whiteSpace   : "nowrap",
    overflow     : "hidden",
    textOverflow : "ellipsis",
    display      : "flex",
    alignItems   : "center",
    gap          : 6,
  },
  probRank: {
    fontSize     : 10,
    fontWeight   : 700,
    color        : "#2d6a4f",
    minWidth     : 20,
  },
  probBarWrap: {
    flex         : 1,
    height       : 6,
    background   : "#f0f7f0",
    borderRadius : 3,
    overflow     : "hidden",
  },
  probBar: {
    height       : "100%",
    borderRadius : 3,
    transition   : "width 0.8s ease",
    minWidth     : 3,
  },
  probPct: {
    fontSize     : 12,
    color        : "#1b4332",
    minWidth     : 42,
    textAlign    : "right",
  },

  // TNAU note
  tnauNote: {
    display      : "flex",
    gap          : 8,
    alignItems   : "flex-start",
    background   : "#f0fdf4",
    border       : "1px solid #d1fae5",
    borderRadius : 10,
    padding      : "10px 14px",
    fontSize     : 12,
    color        : "#3d7a57",
    lineHeight   : 1.5,
  },
  tnauIcon: {
    flexShrink   : 0,
    marginTop    : 1,
  },

  // Footer
  footer: {
    position     : "relative",
    zIndex       : 1,
    textAlign    : "center",
    padding      : "20px 24px",
    fontSize     : 12,
    color        : "#9eb8a8",
    borderTop    : "1px solid #e8f5e9",
    background   : "#f9fdf9",
    display      : "flex",
    justifyContent: "center",
    gap          : 10,
    alignItems   : "center",
  },
  footerDot: {
    opacity      : 0.4,
  },
};