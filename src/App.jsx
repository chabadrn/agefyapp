import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { db } from "./firebase";
import Tesseract from "tesseract.js";

// Generate 6-character alphanumeric code
function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase().slice(0, 6);
}

// Calculate age from DOB
function calculateAge(dobString) {
  const today = new Date();
  const birth = new Date(dobString);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

// Extract DOB from text (looks for patterns like DD/MM/YYYY, DD-MM-YYYY, etc.)
function extractDOBFromText(text) {
  // Try multiple date formats
  const patterns = [
    /(\d{1,2})\/(\d{1,2})\/(\d{4})/g,  // DD/MM/YYYY
    /(\d{1,2})-(\d{1,2})-(\d{4})/g,    // DD-MM-YYYY
    /(\d{4})\/(\d{1,2})\/(\d{1,2})/g,  // YYYY/MM/DD
    /(\d{4})-(\d{1,2})-(\d{1,2})/g,    // YYYY-MM-DD
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const parts = match[0].split(/[\/-]/);
      let year, month, day;

      if (parts[2].length === 4) {
        // DD/MM/YYYY format
        day = parts[0];
        month = parts[1];
        year = parts[2];
      } else {
        // YYYY/MM/DD format
        year = parts[0];
        month = parts[1];
        day = parts[2];
      }

      // Validate and format as YYYY-MM-DD
      if (year && month && day) {
        const formatted = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
        const dateObj = new Date(formatted);
        if (!isNaN(dateObj.getTime())) {
          return formatted;
        }
      }
    }
  }
  return null;
}

// ─── LOGO ─────────────────────────────────────────────────
function AgefyLogo({ size = "large" }) {
  const fontSize    = size === "large" ? 38 : 28;
  const bracketSize = size === "large" ? 70 : 52;
  const sw          = size === "large" ? 3  : 2.5;
  const bw          = bracketSize * 1.8;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      style={{ display: "flex", alignItems: "center", justifyContent: "center" }}
    >
      <div style={{ position: "relative", width: bw, height: bw }}>
        <svg style={{ position: "absolute", top: 0, left: 0 }} width={bw} height={bw} fill="none">
          <path d={`M ${bracketSize*0.35} 0 L 0 0 L 0 ${bracketSize*0.35}`}    stroke="#111827" strokeWidth={sw} strokeLinecap="round"/>
          <path d={`M ${bracketSize*1.45} 0 L ${bw} 0 L ${bw} ${bracketSize*0.35}`}   stroke="#111827" strokeWidth={sw} strokeLinecap="round"/>
          <path d={`M 0 ${bracketSize*1.45} L 0 ${bw} L ${bracketSize*0.35} ${bw}`}  stroke="#111827" strokeWidth={sw} strokeLinecap="round"/>
          <path d={`M ${bw} ${bracketSize*1.45} L ${bw} ${bw} L ${bracketSize*1.45} ${bw}`} stroke="#111827" strokeWidth={sw} strokeLinecap="round"/>
        </svg>
        <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <span style={{ fontSize, fontWeight:900, color:"#111827", fontFamily:"'DM Sans',sans-serif", letterSpacing:"-1px" }}>
            Age<span style={{ color:"#22c55e" }}>fy</span>
          </span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── SHARED UI ────────────────────────────────────────────
function StatusBar() {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 20px 4px", fontSize:11, fontWeight:600, color:"#111827", flexShrink:0 }}>
      <span>9:41</span>
      <div style={{ display:"flex", gap:5, alignItems:"center" }}>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
          <rect x="0" y="4" width="3" height="8" rx="1" fill="#111827"/><rect x="4" y="2" width="3" height="10" rx="1" fill="#111827"/><rect x="8" y="0" width="3" height="12" rx="1" fill="#111827"/><rect x="12" y="0" width="3" height="12" rx="1" fill="#e5e7eb"/>
        </svg>
        <svg width="15" height="12" viewBox="0 0 15 12" fill="none">
          <path d="M7.5 2.5C9.8 2.5 11.8 3.5 13.2 5L14.5 3.7C12.7 1.9 10.2 0.8 7.5 0.8C4.8 0.8 2.3 1.9 0.5 3.7L1.8 5C3.2 3.5 5.2 2.5 7.5 2.5Z" fill="#111827"/><path d="M7.5 5.5C9 5.5 10.3 6.1 11.3 7.1L12.6 5.8C11.2 4.4 9.4 3.5 7.5 3.5C5.6 3.5 3.8 4.4 2.4 5.8L3.7 7.1C4.7 6.1 6 5.5 7.5 5.5Z" fill="#111827"/><circle cx="7.5" cy="10" r="1.5" fill="#111827"/>
        </svg>
        <svg width="25" height="12" viewBox="0 0 25 12" fill="none">
          <rect x="0.5" y="0.5" width="21" height="11" rx="2.5" stroke="#111827" strokeOpacity="0.35"/><rect x="2" y="2" width="16" height="8" rx="1.5" fill="#111827"/><path d="M23 4.5V7.5C23.8 7.2 24.5 6.4 24.5 6C24.5 5.6 23.8 4.8 23 4.5Z" fill="#111827" fillOpacity="0.4"/>
        </svg>
      </div>
    </div>
  );
}

function BackBtn({ onClick }) {
  return (
    <button onClick={onClick} style={{
      background:"none", border:"none", cursor:"pointer",
      fontSize:18, color:"#111827", padding:"4px 0",
      display:"flex", alignItems:"center", gap:4,
      fontFamily:"'DM Sans',sans-serif", fontWeight:500,
      marginBottom:8, flexShrink:0, width:"fit-content"
    }}>‹</button>
  );
}

function BlackBtn({ label, onClick, style={}, disabled=false }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      width:"100%", padding:"13px 16px",
      background: disabled ? "#d1d5db" : "#111827", color:"#fff", border:"none",
      borderRadius:8, fontFamily:"'DM Sans',sans-serif",
      fontSize:13, fontWeight:700, cursor: disabled ? "not-allowed" : "pointer",
      letterSpacing:".04em", transition:"opacity .15s", ...style
    }}
    onMouseEnter={e=>!disabled && (e.currentTarget.style.opacity=".85")}
    onMouseLeave={e=>!disabled && (e.currentTarget.style.opacity="1")}
    >{label}</button>
  );
}

function GreenBtn({ label, onClick, style={}, disabled=false }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      width:"100%", padding:"13px 16px",
      background: disabled ? "#c7f0d8" : "#22c55e", color:"#fff", border:"none",
      borderRadius:8, fontFamily:"'DM Sans',sans-serif",
      fontSize:13, fontWeight:700, cursor: disabled ? "not-allowed" : "pointer",
      letterSpacing:".04em", transition:"opacity .15s", ...style
    }}
    onMouseEnter={e=>!disabled && (e.currentTarget.style.opacity=".85")}
    onMouseLeave={e=>!disabled && (e.currentTarget.style.opacity="1")}
    >{label}</button>
  );
}

function OutlineBtn({ label, onClick, style={} }) {
  return (
    <button onClick={onClick} style={{
      width:"100%", padding:"13px 16px",
      background:"#fff", color:"#111827",
      border:"1px solid #d1d5db",
      borderRadius:8, fontFamily:"'DM Sans',sans-serif",
      fontSize:13, fontWeight:500, cursor:"pointer",
      transition:"all .15s", ...style
    }}
    onMouseEnter={e=>{ e.currentTarget.style.borderColor="#111827"; }}
    onMouseLeave={e=>{ e.currentTarget.style.borderColor="#d1d5db"; }}
    >{label}</button>
  );
}

// ─── SPLASH ───────────────────────────────────────────────
function Splash() {
  return (
    <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}>
      <AgefyLogo size="large" />
      <motion.p
        initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
        transition={{ delay:0.7, duration:0.5 }}
        style={{ fontSize:11, color:"#9ca3af", letterSpacing:".08em", textTransform:"uppercase", marginTop:18 }}
      >Age Verification Made Simple</motion.p>
      <div style={{ display:"flex", gap:7, marginTop:44 }}>
        {[0,1,2].map(i=>(
          <motion.div key={i}
            animate={{ scale:[0.5,1,0.5], opacity:[0.3,1,0.3] }}
            transition={{ duration:1.2, delay:i*0.2, repeat:Infinity, ease:"easeInOut" }}
            style={{ width:7, height:7, borderRadius:"50%", background:"#22c55e" }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── ROLE SELECT ──────────────────────────────────────────
function RoleSelect({ go }) {
  return (
    <div style={S.screen}>
      <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}>
        <div style={{ marginBottom:32 }}>
          <AgefyLogo size="small" />
        </div>
        <div style={{ width:"100%", display:"flex", flexDirection:"column", gap:12 }}>
          <OutlineBtn label="I am a Buyer"   onClick={()=>go("idUpload")} />
          <OutlineBtn label="I am a Cashier" onClick={()=>go("cashierLookup")} />
        </div>
      </div>
    </div>
  );
}

// ─── ID UPLOAD WITH OCR ───────────────────────────────────
function IdUpload({ go }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState(null);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) {
      setFile(f);
      setScanError(null);
      const reader = new FileReader();
      reader.onload = (ev) => setPreview(ev.target.result);
      reader.readAsDataURL(f);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setScanError("Please select an ID photo");
      return;
    }

    setScanning(true);
    setScanError(null);

    try {
      // Use Tesseract to extract text from image
      const result = await Tesseract.recognize(file, "eng", {
        logger: (m) => console.log(m),
      });

      const extractedText = result.data.text;
      console.log("Extracted text:", extractedText);

      // Try to extract DOB from the text
      const dobFromText = extractDOBFromText(extractedText);

      if (!dobFromText) {
        setScanError("Could not find date of birth in ID. Please enter manually.");
        setScanning(false);
        return;
      }

      // Extract names - look for common name patterns
      const lines = extractedText.split("\n").filter(line => line.trim());
      const firstName = lines[0]?.split(/\s+/)[0] || "User";
      const surname = lines[0]?.split(/\s+/)[1] || "Verified";

      const extractedData = {
        firstName: firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase(),
        surname: surname.charAt(0).toUpperCase() + surname.slice(1).toLowerCase(),
        dob: dobFromText, // ← Real DOB extracted from image
      };

      console.log("Extracted data:", extractedData);

      go("confirmDetails", { autoFilled: extractedData });
    } catch (err) {
      console.error("OCR error:", err);
      setScanError("Failed to scan ID. Please try again or enter manually.");
    } finally {
      setScanning(false);
    }
  };

  return (
    <div style={S.screen}>
      <BackBtn onClick={()=>go("roleSelect")} />
      <h2 style={S.title}>ID Verification</h2>
      <p style={S.sub}>Upload a photo of your ID (Passport, Driver's License, etc.)</p>

      {/* Upload box */}
      <div style={{
        border:"2px dashed #22c55e", borderRadius:12,
        padding:20, marginBottom:20, textAlign:"center",
        background:"#f0fdf4", cursor: scanning ? "not-allowed" : "pointer", 
        transition:"all .2s", opacity: scanning ? 0.6 : 1
      }}
      onMouseEnter={e=>!scanning && (e.currentTarget.style.background="#e7f5e7")}
      onMouseLeave={e=>!scanning && (e.currentTarget.style.background="#f0fdf4")}
      onClick={()=>!scanning && document.getElementById("fileInput").click()}
      >
        <input
          id="fileInput"
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          style={{ display:"none" }}
          disabled={scanning}
        />
        {preview ? (
          <img src={preview} alt="ID" style={{ maxWidth:"100%", maxHeight:150, borderRadius:8 }}/>
        ) : (
          <>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ margin:"0 auto 8px" }}>
              <rect x="8" y="12" width="32" height="24" rx="2" stroke="#22c55e" strokeWidth="2"/>
              <circle cx="20" cy="18" r="3" fill="#22c55e"/>
              <path d="M8 32L18 22L32 32" stroke="#22c55e" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <p style={{ fontSize:13, fontWeight:600, color:"#111827" }}>Upload ID Photo</p>
            <p style={{ fontSize:11, color:"#6b7280", marginTop:4 }}>Tap to select or drag & drop</p>
          </>
        )}
      </div>

      {scanError && (
        <motion.div
          initial={{ opacity:0, y:-8 }}
          animate={{ opacity:1, y:0 }}
          style={{
            width:"100%", padding:12, background:"#fee2e2",
            border:"1px solid #fecaca", borderRadius:8,
            color:"#dc2626", fontSize:12, textAlign:"center",
            marginBottom:16, fontWeight:600
          }}
        >
          ⚠️ {scanError}
        </motion.div>
      )}

      {preview && (
        <button
          onClick={() => { setFile(null); setPreview(null); setScanError(null); }}
          disabled={scanning}
          style={{ width:"100%", padding:8, background:"#fee2e2", border:"1px solid #fecaca", borderRadius:8, color:"#dc2626", fontSize:12, fontWeight:600, cursor: scanning ? "not-allowed" : "pointer", marginBottom:12, opacity: scanning ? 0.6 : 1 }}
        >
          Clear & Choose Another
        </button>
      )}

      <GreenBtn label={scanning ? "Scanning ID..." : "SCAN"} onClick={handleUpload} disabled={scanning} style={{ marginBottom:10 }} />
      <OutlineBtn label="Skip — Fill in manually" onClick={()=>go("confirmDetails", { autoFilled: null })} disabled={scanning} />
    </div>
  );
}

// ─── CONFIRM DETAILS ──────────────────────────────────────
function ConfirmDetails({ go, autoFilled }) {
  const [firstName, setFirstName] = useState(autoFilled?.firstName || "");
  const [surname, setSurname] = useState(autoFilled?.surname || "");
  const [dob, setDob] = useState(autoFilled?.dob || "");
  const [age, setAge] = useState(null);

  useEffect(() => {
    if (dob) {
      const calculatedAge = calculateAge(dob);
      setAge(calculatedAge);
    }
  }, [dob]);

  const handleSubmit = async () => {
    if (!firstName || !surname || !dob) {
      alert("Please fill all fields");
      return;
    }
    if (age === null || age < 0) {
      alert("Invalid date of birth");
      return;
    }

    const code = generateCode();
    const isLegal = age >= 18;

    try {
      await setDoc(doc(db, "verifications", code), {
        code, firstName, surname, dob, age, isLegal,
        createdAt: new Date().toISOString()
      });
      go("resultPage", { code, firstName, surname, age, isLegal });
    } catch (err) {
      console.error("Firebase error:", err);
      alert("Error saving verification. Please try again.");
    }
  };

  return (
    <div style={S.screen}>
      <BackBtn onClick={()=>go("idUpload")} />
      <h2 style={S.title}>Confirm Details</h2>

      <div style={{ flex:1 }}>
        <label style={labelStyle}>First Name</label>
        <input
          value={firstName}
          onChange={(e)=>setFirstName(e.target.value)}
          placeholder="Enter first name"
          style={inputStyle}
        />

        <label style={labelStyle}>Surname</label>
        <input
          value={surname}
          onChange={(e)=>setSurname(e.target.value)}
          placeholder="Enter surname"
          style={inputStyle}
        />

        <label style={labelStyle}>Date of Birth</label>
        <input
          type="date"
          value={dob}
          onChange={(e)=>setDob(e.target.value)}
          style={inputStyle}
        />

        {age !== null && (
          <p style={{ marginTop:8, fontSize:12, fontWeight:700, color: age >= 18 ? "#22c55e" : "#ef4444" }}>
            Age: {age} years old {age >= 18 ? "✓" : "✗"}
          </p>
        )}
      </div>

      <BlackBtn label="Submit" onClick={handleSubmit} disabled={!firstName || !surname || !dob} />
    </div>
  );
}

// ─── RESULT PAGE (Buyer sees code) ────────────────────────
function ResultPage({ go, code, firstName, age, isLegal }) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={S.screen}>
      <h2 style={S.title}>{isLegal ? "Age Verified!" : "Underage Alert"}</h2>

      <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:12 }}>
        {isLegal ? (
          <>
            <motion.div
              initial={{ scale:0 }}
              animate={{ scale:1 }}
              transition={{ type:"spring", stiffness:260, damping:18 }}
              style={{
                width:80, height:80, borderRadius:"50%",
                border:"2.5px solid #22c55e",
                display:"flex", alignItems:"center", justifyContent:"center"
              }}
            >
              <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                <path d="M8 18L15 25L28 11" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </motion.div>
            <p style={{ fontSize:11, color:"#6b7280" }}>You are of legal age to purchase</p>

            {/* 6-char code display */}
            <motion.div
              initial={{ opacity:0, y:8 }}
              animate={{ opacity:1, y:0 }}
              transition={{ delay:0.3 }}
              style={{
                background:"#111827", color:"#fff", padding:"16px 20px",
                borderRadius:10, fontFamily:"'Space Mono',monospace",
                fontSize:24, fontWeight:700, letterSpacing:"4px",
                marginTop:16, width:"100%", textAlign:"center"
              }}
            >
              {code}
            </motion.div>
            <p style={{ fontSize:10, color:"#9ca3af", textAlign:"center", marginTop:8 }}>
              Show this code to the cashier
            </p>

            {/* Copy button */}
            <button
              onClick={handleCopyCode}
              style={{
                width:"100%", padding:10, marginTop:12,
                background: copied ? "#dcfce7" : "#f3f4f6",
                border: "1px solid #e5e7eb",
                borderRadius:8, color: copied ? "#22c55e" : "#111827",
                fontSize:12, fontWeight:600, cursor:"pointer",
                transition:"all .2s"
              }}
            >
              {copied ? "✓ Copied!" : "📋 Copy Code"}
            </button>
          </>
        ) : (
          <>
            <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
              <circle cx="36" cy="36" r="34" fill="#fee2e2" stroke="#fca5a5" strokeWidth="2"/>
              <line x1="26" y1="26" x2="46" y2="46" stroke="#ef4444" strokeWidth="3" strokeLinecap="round"/>
              <line x1="46" y1="26" x2="26" y2="46" stroke="#ef4444" strokeWidth="3" strokeLinecap="round"/>
            </svg>
            <p style={{ fontSize:12, fontWeight:700, color:"#ef4444", letterSpacing:".04em", textTransform:"uppercase" }}>Underage</p>
            <p style={{ fontSize:11, color:"#6b7280" }}>You must be 18+ to purchase</p>
          </>
        )}
      </div>

      {isLegal ? (
        <GreenBtn label="Done" onClick={()=>go("roleSelect")} />
      ) : (
        <OutlineBtn label="Go Back" onClick={()=>go("roleSelect")} />
      )}
    </div>
  );
}

// ─── CASHIER LOOKUP ───────────────────────────────────────
function CashierLookup({ go }) {
  const [code, setCode] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLookup = async () => {
    if (!code.trim()) {
      setError("Please enter a code");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const docSnap = await getDoc(doc(db, "verifications", code.toUpperCase()));
      if (!docSnap.exists()) {
        setError("Verification code not found.");
        setLoading(false);
        return;
      }

      const data = docSnap.data();
      setResult(data);
      setLoading(false);
      setCode("");
    } catch (err) {
      console.error("Lookup error:", err);
      setError("Error looking up code. Please try again.");
      setLoading(false);
    }
  };

  if (result) {
    return <CashierResult go={go} data={result} onScanAnother={() => setResult(null)} />;
  }

  return (
    <div style={S.screen}>
      <BackBtn onClick={()=>go("roleSelect")} />
      <h2 style={S.title}>Scan Verification Code</h2>
      <p style={S.sub}>Ask the buyer for their 6-character code</p>

      <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}>
        {/* Code input */}
        <input
          value={code}
          onChange={(e)=>setCode(e.target.value.toUpperCase().slice(0, 6))}
          placeholder="Enter 6-char code"
          maxLength="6"
          disabled={loading}
          style={{
            width:"100%", padding:"14px", marginBottom:16,
            border:"1.5px solid #22c55e", borderRadius:10,
            fontSize:18, fontWeight:700, letterSpacing:"4px",
            textAlign:"center", fontFamily:"'Space Mono',monospace",
            outline:"none", background:"#f0fdf4",
            opacity: loading ? 0.6 : 1, cursor: loading ? "not-allowed" : "auto"
          }}
        />

        {error && (
          <motion.div
            initial={{ opacity:0, y:-8 }}
            animate={{ opacity:1, y:0 }}
            style={{
              width:"100%", padding:12, background:"#fee2e2",
              border:"1px solid #fecaca", borderRadius:8,
              color:"#dc2626", fontSize:12, textAlign:"center",
              marginBottom:16, fontWeight:600
            }}
          >
            ⚠️ {error}
          </motion.div>
        )}
      </div>

      <GreenBtn
        label={loading ? "Looking up..." : "VERIFY"}
        onClick={handleLookup}
        disabled={loading || code.length !== 6}
      />
    </div>
  );
}

// ─── CASHIER RESULT ───────────────────────────────────────
function CashierResult({ go, data, onScanAnother }) {
  const { firstName, surname, age, isLegal } = data;

  return (
    <div style={S.screen}>
      <BackBtn onClick={()=>go("roleSelect")} />
      <h2 style={S.title}>{isLegal ? "Approved" : "Denied"}</h2>

      {isLegal ? (
        <>
          <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8 }}>
            <motion.div
              initial={{ scale:0 }}
              animate={{ scale:1 }}
              transition={{ type:"spring", stiffness:260, damping:18 }}
              style={{
                width:72, height:72, borderRadius:"50%",
                border:"2.5px solid #22c55e",
                display:"flex", alignItems:"center", justifyContent:"center"
              }}
            >
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <path d="M7 16L13 22L25 10" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </motion.div>
            <p style={{ fontSize:12, fontWeight:700, color:"#22c55e", letterSpacing:".08em", textTransform:"uppercase" }}>
              Legal Age Verified
            </p>
          </div>

          {/* Person card */}
          <div style={{
            border:"1px solid #e5e7eb", borderRadius:10,
            padding:"12px 14px", display:"flex", alignItems:"center", gap:12, marginBottom:16
          }}>
            <div style={{
              width:40, height:40, background:"#e5e7eb", borderRadius:"50%",
              display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0
            }}>
              <svg width="20" height="22" viewBox="0 0 20 22" fill="none">
                <circle cx="10" cy="7" r="4" fill="#9ca3af"/><path d="M2 21c0-4.4 3.6-8 8-8s8 3.6 8 8" stroke="#9ca3af" strokeWidth="1.5" fill="none"/>
              </svg>
            </div>
            <div>
              <p style={{ fontSize:12, fontWeight:600, color:"#111827" }}>{firstName} {surname}</p>
              <p style={{ fontSize:11, color:"#6b7280" }}>Age: {age}</p>
              <p style={{ fontSize:11, fontWeight:600, color:"#22c55e" }}>✓ Approved – OK to sell</p>
            </div>
          </div>

          <GreenBtn label="Scan Another" onClick={onScanAnother} />
        </>
      ) : (
        <>
          <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8 }}>
            <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
              <circle cx="36" cy="36" r="34" fill="#fee2e2" stroke="#fca5a5" strokeWidth="2"/>
              <line x1="26" y1="26" x2="46" y2="46" stroke="#ef4444" strokeWidth="3" strokeLinecap="round"/>
              <line x1="46" y1="26" x2="26" y2="46" stroke="#ef4444" strokeWidth="3" strokeLinecap="round"/>
            </svg>
            <p style={{ fontSize:12, fontWeight:700, color:"#ef4444", letterSpacing:".08em", textTransform:"uppercase" }}>
              Sale Denied
            </p>
          </div>

          {/* Person card */}
          <div style={{
            border:"1px solid #e5e7eb", borderRadius:10,
            padding:"12px 14px", display:"flex", alignItems:"center", gap:12, marginBottom:16
          }}>
            <div style={{
              width:40, height:40, background:"#e5e7eb", borderRadius:"50%",
              display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0
            }}>
              <svg width="20" height="22" viewBox="0 0 20 22" fill="none">
                <circle cx="10" cy="7" r="4" fill="#9ca3af"/><path d="M2 21c0-4.4 3.6-8 8-8s8 3.6 8 8" stroke="#9ca3af" strokeWidth="1.5" fill="none"/>
              </svg>
            </div>
            <div>
              <p style={{ fontSize:12, fontWeight:600, color:"#111827" }}>{firstName} {surname}</p>
              <p style={{ fontSize:11, color:"#6b7280" }}>Age: {age}</p>
              <p style={{ fontSize:11, fontWeight:600, color:"#ef4444" }}>✗ Denied – Do not sell</p>
            </div>
          </div>

          <OutlineBtn label="Scan Another" onClick={onScanAnother} />
        </>
      )}
    </div>
  );
}

// ─── SHARED STYLES ────────────────────────────────────────
const inputStyle = {
  width:"100%", padding:"12px", marginBottom:"10px",
  border:"1px solid #e5e7eb", borderRadius:"8px",
  fontSize:"13px", outline:"none", fontFamily:"'DM Sans',sans-serif"
};

const labelStyle = {
  fontSize:11, fontWeight:600, color:"#6b7280",
  marginBottom:5, display:"block"
};

const S = {
  screen: {
    flex:1, display:"flex", flexDirection:"column",
    padding:"8px 20px 28px", animation:"fadeIn .2s ease",
    overflowY:"auto"
  },
  title: {
    fontSize:16, fontWeight:700, color:"#111827",
    textAlign:"center", marginBottom:6
  },
  sub: {
    fontSize:12, color:"#6b7280",
    textAlign:"center", marginBottom:18
  }
};

// ─── SCREEN MAP ───────────────────────────────────────────
const SCREENS = {
  roleSelect:     (p) => <RoleSelect        {...p}/>,
  idUpload:       (p) => <IdUpload          {...p}/>,
  confirmDetails: (p) => <ConfirmDetails    {...p}/>,
  resultPage:     (p) => <ResultPage        {...p}/>,
  cashierLookup:  (p) => <CashierLookup     {...p}/>,
};

// ─── ROOT ─────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("splash");
  const [screenProps, setScreenProps] = useState({});

  const go = (nextScreen, props = {}) => {
    setScreen(nextScreen);
    setScreenProps(props);
  };

  useEffect(() => {
    if (screen !== "splash") return;
    const t = setTimeout(() => setScreen("roleSelect"), 2500);
    return () => clearTimeout(t);
  }, [screen]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;900&family=Space+Mono:wght@400;700&display=swap');
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        body{font-family:'DM Sans',sans-serif;background:#e5e7eb;min-height:100vh;display:flex;align-items:center;justify-content:center;}
        #root{display:flex;align-items:center;justify-content:center;min-height:100vh;width:100%;}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
      `}</style>

      <div style={{
        width:375, minHeight:720, background:"#fff",
        borderRadius:44, overflow:"hidden",
        boxShadow:"0 40px 100px rgba(0,0,0,.22), 0 0 0 1px rgba(0,0,0,.08)",
        display:"flex", flexDirection:"column"
      }}>
        <StatusBar />
        <div style={{ flex:1, display:"flex", flexDirection:"column" }}>
          {screen === "splash" ? <Splash /> : SCREENS[screen]?.({ go, ...screenProps })}
        </div>
        <div style={{
          width:120, height:4, background:"#111827", opacity:.12,
          borderRadius:100, margin:"6px auto 12px", flexShrink:0
        }}/>
      </div>
    </>
  );
}
