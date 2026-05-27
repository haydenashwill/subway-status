import { useState, useEffect, useCallback } from "react";

const LINE_META = {
  "1": { color: "#EE352E", text: "#fff" },
  "2": { color: "#EE352E", text: "#fff" },
  "3": { color: "#EE352E", text: "#fff" },
  "4": { color: "#00933C", text: "#fff" },
  "5": { color: "#00933C", text: "#fff" },
  "6": { color: "#00933C", text: "#fff" },
  "7": { color: "#B933AD", text: "#fff" },
  "A": { color: "#0039A6", text: "#fff" },
  "C": { color: "#0039A6", text: "#fff" },
  "E": { color: "#0039A6", text: "#fff" },
  "B": { color: "#FF6319", text: "#fff" },
  "D": { color: "#FF6319", text: "#fff" },
  "F": { color: "#FF6319", text: "#fff" },
  "M": { color: "#FF6319", text: "#fff" },
  "G": { color: "#6CBE45", text: "#fff" },
  "J": { color: "#996633", text: "#fff" },
  "Z": { color: "#996633", text: "#fff" },
  "L": { color: "#A7A9AC", text: "#1a1a1a" },
  "N": { color: "#FCCC0A", text: "#1a1a1a" },
  "Q": { color: "#FCCC0A", text: "#1a1a1a" },
  "R": { color: "#FCCC0A", text: "#1a1a1a" },
  "W": { color: "#FCCC0A", text: "#1a1a1a" },
  "S": { color: "#808183", text: "#fff" },
};

const LINE_ORDER = ["1","2","3","4","5","6","7","A","C","E","B","D","F","M","G","J","Z","L","N","Q","R","W","S"];

const STATUS_STYLE = {
  "Good Service":   { bg: "#0a2e1a", border: "#00933C", label: "#00933C", dot: "#00933C" },
  "Delays":         { bg: "#2e1a0a", border: "#FF6319", label: "#FF6319", dot: "#FF6319" },
  "Service Change": { bg: "#1a1a2e", border: "#FCCC0A", label: "#FCCC0A", dot: "#FCCC0A" },
  "Planned Work":   { bg: "#1a1a1a", border: "#A7A9AC", label: "#A7A9AC", dot: "#A7A9AC" },
  "Suspended":      { bg: "#2e0a0a", border: "#EE352E", label: "#EE352E", dot: "#EE352E" },
};

function parseAlerts(data) {
  const lineStatus = {};
  const alerts = [];
  LINE_ORDER.forEach(l => { lineStatus[l] = { status: "Good Service", details: "" }; });

  const entities = data?.entity || [];
  entities.forEach(entity => {
    const alert = entity?.alert;
    if (!alert) return;
    const header = alert.headerText?.translation?.[0]?.text || "";
    const description = alert.descriptionText?.translation?.[0]?.text || "";
    const affectedLines = [];

    (alert.informedEntity || []).forEach(ie => {
      const route = ie.routeId?.toUpperCase();
      if (route && LINE_META[route]) {
        affectedLines.push(route);
        const effect = alert.effect || "";
        let status = "Service Change";
        if (effect === "SIGNIFICANT_DELAYS" || effect === "DETOUR") status = "Delays";
        else if (effect === "NO_SERVICE") status = "Suspended";
        else if (effect === "MODIFIED_SERVICE" || effect === "REDUCED_SERVICE") status = "Service Change";
        else if (effect === "OTHER_EFFECT" || effect === "UNKNOWN_EFFECT") status = "Planned Work";
        if (lineStatus[route].status === "Good Service") {
          lineStatus[route] = { status, details: header };
        }
      }
    });

    if (affectedLines.length > 0) {
      alerts.push({
        lines: [...new Set(affectedLines)],
        headline: header,
        description: description,
      });
    }
  });

  return { lineStatus, alerts };
}

async function fetchSubwayStatus() {
const resp = await fetch("/api/subway");  if (!resp.ok) throw new Error("MTA API error");
  const data = await resp.json();
  return parseAlerts(data);
}

function LineBadge({ line, status, onClick, selected }) {
  const meta = LINE_META[line] || { color: "#555", text: "#fff" };
  const st = STATUS_STYLE[status] || STATUS_STYLE["Good Service"];
  return (
    <button
      onClick={() => onClick(line)}
      style={{
        display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
        background: selected ? st.bg : "transparent",
        border: `1.5px solid ${selected ? st.border : "#2a2a2a"}`,
        borderRadius: 10, padding: "10px 8px", cursor: "pointer",
        transition: "all 0.15s ease", minWidth: 60,
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = meta.color; e.currentTarget.style.background = st.bg; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = selected ? st.border : "#2a2a2a"; e.currentTarget.style.background = selected ? st.bg : "transparent"; }}
    >
      <div style={{
        width: 38, height: 38, borderRadius: "50%",
        background: meta.color, color: meta.text,
        fontFamily: "'Bebas Neue', sans-serif",
        fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center",
        boxShadow: `0 0 8px ${meta.color}55`,
      }}>
        {line}
      </div>
      <div style={{
        width: 7, height: 7, borderRadius: "50%",
        background: st.dot, boxShadow: `0 0 5px ${st.dot}`,
      }} />
    </button>
  );
}

function AlertCard({ alert }) {
  const lines = alert.lines || [];
  return (
    <div style={{
      background: "#111", border: "1px solid #252525", borderRadius: 10,
      padding: "14px 16px", display: "flex", flexDirection: "column", gap: 8,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        {lines.map(l => {
          const m = LINE_META[l] || { color: "#555", text: "#fff" };
          return (
            <span key={l} style={{
              background: m.color, color: m.text,
              fontFamily: "'Bebas Neue', sans-serif", fontSize: 14,
              borderRadius: "50%", width: 22, height: 22,
              display: "inline-flex", alignItems: "center", justifyContent: "center",
            }}>{l}</span>
          );
        })}
        <span style={{ color: "#fff", fontFamily: "'Syne', sans-serif", fontSize: 13, fontWeight: 600 }}>
          {alert.headline}
        </span>
      </div>
      {alert.description && (
        <p style={{ color: "#888", fontFamily: "'Syne', sans-serif", fontSize: 12, margin: 0, lineHeight: 1.5 }}>
          {alert.description}
        </p>
      )}
    </div>
  );
}

export default function SubwayStatus() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const result = await fetchSubwayStatus();
      setData(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, []);

  const lines = data?.lineStatus || {};
  const alerts = data?.alerts || [];
  const selectedLineData = selected ? lines[selected] : null;
  const selectedAlerts = selected ? alerts.filter(a => a.lines?.includes(selected)) : alerts;

  const statusCounts = LINE_ORDER.reduce((acc, l) => {
    const s = lines[l]?.status || "Good Service";
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});

  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  const dateStr = now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Syne:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0d0d0d; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
      <div style={{
        background: "#0d0d0d", minHeight: "100vh", color: "#fff",
        fontFamily: "'Syne', sans-serif", padding: "0 0 40px",
      }}>
        <div style={{
          borderBottom: "1px solid #1e1e1e", padding: "20px 24px 16px",
          display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16,
        }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <div style={{
                width: 32, height: 32, borderRadius: "50%",
                background: "linear-gradient(135deg, #0039A6, #EE352E)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 14, color: "#fff" }}>M</span>
              </div>
              <h1 style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: 28, letterSpacing: 2, color: "#fff", lineHeight: 1,
              }}>NYC SUBWAY STATUS</h1>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <span style={{ color: "#555", fontSize: 11, fontWeight: 600, letterSpacing: 1 }}>{dateStr}</span>
              <span style={{ color: "#333" }}>·</span>
              <span style={{ color: "#555", fontSize: 11, fontWeight: 600, letterSpacing: 1 }}>{timeStr}</span>
              {data && <><span style={{ color: "#333" }}>·</span><span style={{ color: "#2a6", fontSize: 11, fontWeight: 600 }}>LIVE</span></>}
            </div>
          </div>
          <button
            onClick={load} disabled={loading}
            style={{
              background: "transparent", border: "1px solid #2a2a2a",
              borderRadius: 8, color: loading ? "#555" : "#ccc",
              padding: "8px 14px", cursor: loading ? "not-allowed" : "pointer",
              fontFamily: "'Syne', sans-serif", fontSize: 12, fontWeight: 600,
              letterSpacing: 0.5, display: "flex", alignItems: "center", gap: 6,
            }}
          >
            <span style={{ display: "inline-block", animation: loading ? "spin 1s linear infinite" : "none" }}>↻</span>
            {loading ? "FETCHING..." : "REFRESH"}
          </button>
        </div>

        {data && (
          <div style={{
            borderBottom: "1px solid #1a1a1a", padding: "10px 24px",
            display: "flex", gap: 16, flexWrap: "wrap", animation: "fadeIn 0.4s ease",
          }}>
            {Object.entries(statusCounts).map(([status, count]) => {
              const st = STATUS_STYLE[status] || STATUS_STYLE["Good Service"];
              return (
                <div key={status} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: st.dot }} />
                  <span style={{ color: "#666", fontSize: 11, fontWeight: 600, letterSpacing: 0.5 }}>
                    {count} {status.toUpperCase()}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ padding: "0 24px" }}>
          {loading && !data && (
            <div style={{ textAlign: "center", padding: "60px 0" }}>
              <div style={{
                width: 40, height: 40, borderRadius: "50%",
                border: "2px solid #222", borderTopColor: "#EE352E",
                animation: "spin 0.8s linear infinite", margin: "0 auto 16px",
              }} />
              <p style={{ color: "#555", fontSize: 12, letterSpacing: 1 }}>PULLING LIVE MTA DATA...</p>
            </div>
          )}

          {error && (
            <div style={{
              margin: "24px 0", padding: 16, background: "#1a0808",
              border: "1px solid #EE352E33", borderRadius: 10, color: "#EE352E",
              fontSize: 12, fontWeight: 600,
            }}>
              ⚠ {error} — try refreshing
            </div>
          )}

          {data && (
            <div style={{ animation: "fadeIn 0.5s ease" }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 20 }}>
                {LINE_ORDER.map(line => (
                  <LineBadge
                    key={line} line={line}
                    status={lines[line]?.status || "Good Service"}
                    onClick={l => setSelected(selected === l ? null : l)}
                    selected={selected === line}
                  />
                ))}
              </div>

              {selected && selectedLineData && (
                <div style={{
                  marginTop: 20, padding: "16px 18px",
                  background: STATUS_STYLE[selectedLineData.status]?.bg || "#111",
                  border: `1px solid ${STATUS_STYLE[selectedLineData.status]?.border || "#333"}`,
                  borderRadius: 12, animation: "fadeIn 0.2s ease",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: "50%",
                      background: LINE_META[selected]?.color, color: LINE_META[selected]?.text,
                      fontFamily: "'Bebas Neue', sans-serif", fontSize: 18,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>{selected}</div>
                    <span style={{
                      fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, letterSpacing: 1,
                      color: STATUS_STYLE[selectedLineData.status]?.label,
                    }}>{selectedLineData.status.toUpperCase()}</span>
                  </div>
                  {selectedLineData.details && (
                    <p style={{ color: "#aaa", fontSize: 13, lineHeight: 1.6, marginTop: 4 }}>
                      {selectedLineData.details}
                    </p>
                  )}
                </div>
              )}

              <div style={{ marginTop: 28 }}>
                <h2 style={{
                  fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, letterSpacing: 2,
                  color: "#444", marginBottom: 12,
                }}>
                  {selected ? `${selected} TRAIN ALERTS` : "SERVICE ALERTS"}
                </h2>
                {(selected ? selectedAlerts : alerts).length === 0 ? (
                  <div style={{
                    padding: "20px 16px", background: "#0a2e1a",
                    border: "1px solid #00933C33", borderRadius: 10,
                    color: "#00933C", fontSize: 13, fontWeight: 600, letterSpacing: 0.5,
                  }}>
                    ✓ {selected ? `No alerts for the ${selected} train` : "No active alerts — all trains running normally"}
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {(selected ? selectedAlerts : alerts).map((a, i) => (
                      <AlertCard key={i} alert={a} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}