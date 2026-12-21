
import React, { useState, useEffect } from "react"; import "./App.css";

const translations = {
  en: {
    home: "Home",
    features: "Features",
    about: "About",
    contact: "Contact",
    login: "Login",
    tagline: "SMART ELECTRICITY GRIEVANCE SYSTEM",
    title: "POWERGUARD",
    slogan: "Predict. Protect. Prevent.",
    description:
      "Intelligent complaint management for a faster, smarter and more reliable electricity service.",
    getStarted: "Get Started →",
    explore: "Explore Features",
    featureLabel: "WHAT WE PROVIDE",
    featureTitle: "Our Key Features",
    aboutLabel: "ABOUT OUR PROJECT",
    aboutTitle: "Powering a Smarter Future",
    aboutDescription:
      "POWERGUARD AI uses Artificial Intelligence and Machine Learning to improve electricity complaint classification, office routing and resolution monitoring.",
    footerDescription: "Smart Electricity Grievance Intelligence System",
    welcome: "Welcome to POWERGUARD AI",
    loginMessage: "Login page will be developed in the next step.",
    backHome: "← Back to Home",
    heroVisual: "SMART POWER / SMARTER FUTURE",
    copyright: "© 2026 POWERGUARD AI. All rights reserved."
  },

  hi: {
    home: "होम",
    features: "विशेषताएँ",
    about: "हमारे बारे में",
    contact: "संपर्क करें",
    login: "लॉगिन",
    tagline: "स्मार्ट बिजली शिकायत प्रणाली",
    title: "POWERGUARD",
    slogan: "भविष्यवाणी करें। सुरक्षा करें। रोकथाम करें।",
    description:
      "तेज़, स्मार्ट और विश्वसनीय बिजली सेवाओं के लिए बुद्धिमान शिकायत प्रबंधन।",
    getStarted: "शुरू करें →",
    explore: "विशेषताएँ देखें",
    featureLabel: "हमारी सेवाएँ",
    featureTitle: "हमारी प्रमुख विशेषताएँ",
    aboutLabel: "हमारे प्रोजेक्ट के बारे में",
    aboutTitle: "एक स्मार्ट भविष्य की ओर",
    aboutDescription:
      "POWERGUARD AI बिजली शिकायतों के वर्गीकरण, सही कार्यालय तक भेजने और समाधान की निगरानी को बेहतर बनाने के लिए आर्टिफिशियल इंटेलिजेंस और मशीन लर्निंग का उपयोग करता है।",
    footerDescription: "स्मार्ट बिजली शिकायत बुद्धिमत्ता प्रणाली",
    welcome: "POWERGUARD AI में आपका स्वागत है",
    loginMessage: "लॉगिन पेज अगले चरण में विकसित किया जाएगा।",
    backHome: "← होम पर वापस जाएँ",
    heroVisual: "स्मार्ट बिजली / बेहतर भविष्य",
    copyright: "© 2026 POWERGUARD AI. सर्वाधिकार सुरक्षित।"
  }
};


function ComplaintForm({ language, onBack }) {
  const isHindi = language === "hi";
  const [submitted, setSubmitted] = useState(false);
  const [reference, setReference] = useState("");
  const [prediction, setPrediction] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    mobile: "",
    email: "",
    district: "",
    complaintType: "",
    address: "",
    description: ""
  });

  const updateField = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/complaints`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(localStorage.getItem("powerguardToken")
              ? {
                Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`
              }
              : {})
          },
          body: JSON.stringify(form)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Complaint submission failed");
      }

      setReference(data.reference_id);
      setPrediction(data.prediction);
      setSubmitted(true);

    } catch (err) {
      setError(err.message || "Unable to submit complaint");
    } finally {
      setSubmitting(false);
    }
  };
  if (submitted) {
    return (
      <section className="complaint-page">
        <div className="complaint-card success-card">
          <h1>Complaint Submitted Successfully!</h1>
          <p>Your Complaint Reference Number:</p>
          <h2>{reference}</h2>
          <p>Please save this reference number for tracking.</p>



          {prediction && (
            <div className="ai-prediction-card">
              <p>AI-POWERED COMPLAINT ANALYSIS</p>

              <div className="ai-prediction-details">
                <p>
                  <strong>Predicted Category:</strong>{" "}
                  {prediction.predicted_category || "Not available"}
                </p>

                <p>
                  <strong>Category Confidence:</strong>{" "}
                  {prediction.category_confidence != null
                    ? `${prediction.category_confidence}%`
                    : "Not available"}
                </p>

                <p>
                  <strong>Suggested Resolving Office:</strong>{" "}
                  {prediction.suggested_office || "Not available"}
                </p>

                <p>
                  <strong>Office Confidence:</strong>{" "}
                  {prediction.office_confidence != null
                    ? `${prediction.office_confidence}%`
                    : "Not available"}
                </p>

                <p>
                  <strong>Estimated Resolution:</strong>{" "}
                  {prediction.estimated_resolution_hours != null
                    ? `${prediction.estimated_resolution_hours} hours`
                    : "Not available"}
                  {prediction.estimated_resolution_days != null &&
                    ` (${prediction.estimated_resolution_days} days)`}
                </p>

                <p>
                  <strong>Deadline Breach Risk:</strong>{" "}
                  {prediction.deadline_risk === "NOT_CONFIGURED" ||
                    prediction.deadline_risk === "DEADLINE_NOT_CONFIGURED"
                    ? "Official SLA rule not configured"
                    : prediction.deadline_risk || "Not available"}
                </p>

                <p>
                  <strong>SLA Deadline:</strong>{" "}
                  {prediction.sla_deadline || "Not configured"}
                </p>

                <p>
                  <strong>SLA Priority:</strong>{" "}
                  {prediction.sla_priority || "Not available"}
                </p>

                <p>
                  <strong>SLA Message:</strong>{" "}
                  {prediction.sla_message || "No SLA information available"}
                </p>

                <p>
                  <strong>Safety Priority:</strong>{" "}
                  {prediction.safety_priority || "Not available"}
                </p>

                <p>
                  <strong>Reason:</strong>{" "}
                  {prediction.reason || "Not available"}
                </p>
              </div>

              <small>
                AI predictions are provisional recommendations.
                Location and consumer category information are incomplete.
                Final verification by an officer is required.
              </small>
            </div>
          )}

          <button className="primary-btn" onClick={onBack}>
            Back to Home
          </button>


          <button className="primary-btn" onClick={onBack}>
            Back to Home
          </button>
        </div>
      </section>
    );
  }
  return (
    <section className="complaint-page">
      <div className="complaint-card">
        <button className="back-btn" onClick={onBack}>
          ← {isHindi ? "वापस जाएँ" : "Back"}
        </button>

        <p className="section-label">
          {isHindi ? "उपभोक्ता शिकायत" : "CONSUMER GRIEVANCE"}
        </p>

        <h1>
          {isHindi ? "बिजली शिकायत दर्ज करें" : "Submit Electricity Complaint"}
        </h1>

        <p>
          {isHindi
            ? "कृपया अपनी शिकायत का विवरण भरें।"
            : "Please provide the details of your electricity complaint."}
        </p>

        <form onSubmit={handleSubmit} className="complaint-form">
          <label>{isHindi ? "पूरा नाम" : "Full Name"}</label>
          <input name="name" value={form.name} onChange={updateField} required placeholder={isHindi ? "अपना नाम दर्ज करें" : "Enter your name"} />

          <label>{isHindi ? "मोबाइल नंबर" : "Mobile Number"}</label>
          <input name="mobile" value={form.mobile} onChange={updateField} required pattern="[0-9]{10}" maxLength="10" placeholder={isHindi ? "10 अंकों का मोबाइल नंबर" : "10-digit mobile number"} />

          <label>{isHindi ? "ईमेल (वैकल्पिक)" : "Email (Optional)"}</label>
          <input name="email" type="email" value={form.email} onChange={updateField} placeholder="example@email.com" />

          <label>{isHindi ? "जिला" : "District"}</label>
          <input name="district" value={form.district} onChange={updateField} required placeholder={isHindi ? "अपना जिला दर्ज करें" : "Enter your district"} />

          <label>{isHindi ? "शिकायत का प्रकार" : "Complaint Type"}</label>
          <select name="complaintType" value={form.complaintType} onChange={updateField} required>
            <option value="">{isHindi ? "शिकायत चुनें" : "Select complaint type"}</option>
            <option value="Power Outage">{isHindi ? "बिजली कटौती" : "Power Outage"}</option>
            <option value="Voltage Issue">{isHindi ? "वोल्टेज समस्या" : "Voltage Issue"}</option>
            <option value="Billing Issue">{isHindi ? "बिलिंग समस्या" : "Billing Issue"}</option>
            <option value="Meter Issue">{isHindi ? "मीटर समस्या" : "Meter Issue"}</option>
            <option value="Other">{isHindi ? "अन्य" : "Other"}</option>
          </select>

          <label>{isHindi ? "पूरा पता" : "Full Address"}</label>
          <textarea name="address" value={form.address} onChange={updateField} required rows="3" placeholder={isHindi ? "अपना पता दर्ज करें" : "Enter your address"} />

          <label>{isHindi ? "शिकायत का विवरण" : "Complaint Description"}</label>
          <textarea name="description" value={form.description} onChange={updateField} required rows="4" placeholder={isHindi ? "अपनी समस्या का विवरण दें" : "Describe your problem"} />
          {error && <p style={{ color: "red" }}>{error}</p>}
          <button
            type="submit"
            className="primary-btn"
            disabled={submitting}
          >
            {submitting
              ? (isHindi ? "जमा हो रहा है..." : "Submitting...")
              : (isHindi ? "शिकायत जमा करें" : "Submit Complaint")}
          </button>
        </form>
      </div>
    </section>
  );

}

function PortalSelection({ onSelect, onBack }) {
  const portals = [
    {
      id: "consumer",
      title: "Consumer Portal",
      description: "Submit complaints and track electricity service requests.",
      button: "Consumer Login"
    },
    {
      id: "officer",
      title: "Officer Portal",
      description: "Manage assigned complaints and update resolution status.",
      button: "Officer Login"
    },
    {
      id: "admin",
      title: "Admin Portal",
      description: "Manage users, offices, complaints and AI analytics.",
      button: "Admin Login"
    }
  ];

  return (
    <section className="portal-page">
      <div className="portal-container">
        <button className="back-btn" onClick={onBack}>
          ← Back to Home
        </button>

        <p className="section-label">POWERGUARD AI ACCESS</p>
        <h1>Select Your Portal</h1>
        <p>Choose your account type to continue.</p>

        <div className="portal-grid">
          {portals.map((portal) => (
            <div className="portal-card" key={portal.id}>
              <h2>{portal.title}</h2>
              <p>{portal.description}</p>
              <button
                className="primary-btn"
                onClick={() => onSelect(portal.id)}
              >
                {portal.button}
              </button>
            </div>
          ))}
        </div>

        <p className="guest-note">
          Want to submit a complaint without an account?
        </p>
        <button
          className="back-btn"
          onClick={() => onSelect("guest")}
        >
          Continue as Guest →
        </button>
      </div>
    </section>
  );
}



function ConsumerDashboard({
  user,
  onLogout,
  onNewComplaint,
  language,
  setLanguage
}) {
  const [activeSection, setActiveSection] = useState("Overview");
  const [complaints, setComplaints] = useState([]);
  const [complaintsLoading, setComplaintsLoading] = useState(false);
  const [complaintsError, setComplaintsError] = useState("");
  const [trackReference, setTrackReference] = useState("");
  const [trackMobile, setTrackMobile] = useState("");
  const [trackedComplaint, setTrackedComplaint] = useState(null);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState("");

  const [readNotifications, setReadNotifications] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("powerguardReadNotifications") || "[]"
      );
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(
      "powerguardReadNotifications",
      JSON.stringify(readNotifications)
    );
  }, [readNotifications]);

  const [preferences, setPreferences] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("powerguardPreferences") ||
        '{"email":true,"sms":true,"inApp":true}'
      );
    } catch {
      return { email: true, sms: true, inApp: true };
    }
  });

  useEffect(() => {
    localStorage.setItem(
      "powerguardPreferences",
      JSON.stringify(preferences)
    );
  }, [preferences]);

  const updatePreference = (key) => {
    setPreferences((previous) => ({
      ...previous,
      [key]: !previous[key]
    }));
  };


  const notifications = complaints.map((item) => ({
    id: String(item.reference_id),
    title: `Complaint ${item.status || "Submitted"}`,
    message: `Your ${item.complaint_type} complaint in ${item.district} is currently ${item.status || "Submitted"}.`,
    status: item.status || "Submitted",
    created_at: item.created_at
  }));

  const unreadNotifications = notifications.filter(
    (item) => !readNotifications.includes(item.id)
  );


  useEffect(() => {
    if (!["Overview", "My Complaints", "Complaint History"].includes(activeSection)) return;
    const fetchComplaints = async () => {
      setComplaintsLoading(true);
      setComplaintsError("");

      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/my-complaints`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load complaints");
        }

        setComplaints(data.complaints || []);
      } catch (error) {
        setComplaintsError(error.message);
      } finally {
        setComplaintsLoading(false);
      }
    };

    fetchComplaints();
  }, [activeSection]);

  const handleTrackComplaint = async (e) => {
    e.preventDefault();

    setTrackLoading(true);
    setTrackError("");
    setTrackedComplaint(null);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/track-complaint`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            reference_id: trackReference,
            mobile: trackMobile
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to track complaint");
      }

      setTrackedComplaint(data.complaint);
    } catch (error) {
      setTrackError(error.message);
    } finally {
      setTrackLoading(false);
    }
  };
  const menuItems = [
    { name: "Overview", icon: "🏠" },
    { name: "My Profile", icon: "👤" },
    { name: "My Complaints", icon: "📋" },
    { name: "Track Complaint", icon: "🔍" },
    { name: "Complaint History", icon: "🕘" },
    { name: "Notifications", icon: "🔔" },
    { name: "Settings", icon: "⚙️" }
  ];

  return (
    <div className="consumer-dashboard">
      <aside className="consumer-sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">⚡</span>
          <div>
            <h2>POWERGUARD</h2>
            <small>AI CONSUMER PORTAL</small>
          </div>
        </div>

        <p className="sidebar-label">MAIN MENU</p>

        <nav>
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`sidebar-link ${activeSection === item.name ? "active" : ""
                }`}
              onClick={() => setActiveSection(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <button className="sidebar-logout" onClick={onLogout}>
          ↪ Logout
        </button>
      </aside>

      <main className="consumer-main">
        <header className="consumer-topbar">
          <div>
            <h2>{activeSection}</h2>
            <p>PowerGuard AI / Consumer Portal / {activeSection}</p>
          </div>

          <div className="consumer-user">
            <div className="user-avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{user.name}</strong>
              <small>Consumer</small>
            </div>
          </div>
        </header>

        {activeSection === "Overview" && (
          <>
            <section className="consumer-welcome">
              <div>
                <span>CONSUMER DASHBOARD</span>
                <h1>Welcome back, {user.name}!</h1>
                <p>
                  Manage your electricity complaints and stay updated
                  on their resolution.
                </p>
              </div>
              <div className="welcome-icon">⚡</div>
            </section>

            <h3 className="dashboard-section-title">Quick Overview</h3>

            <section className="consumer-stats">
              <div className="consumer-stat-card">
                <span>📋</span>
                <p>Total Complaints</p>
                <h2>{complaints.length}</h2>
                <small>Complaint records</small>
              </div>

              <div className="consumer-stat-card">
                <span>⏳</span>
                <p>In Progress</p>
                <h2>
                  {complaints.filter(
                    (item) => item.status?.toLowerCase() === "in progress"
                  ).length}
                </h2>
                <small>Awaiting resolution</small>
              </div>

              <div className="consumer-stat-card">
                <span>✅</span>
                <p>Resolved</p>
                <h2>
                  {complaints.filter(
                    (item) => item.status?.toLowerCase() === "resolved"
                  ).length}
                </h2>
                <small>Successfully resolved</small>
              </div>
            </section>

            <section className="consumer-content-card">
              <div>
                <h3>Need electricity service support?</h3>
                <p>Submit a complaint and let PowerGuard AI assist you.</p>
              </div>
              <button
                className="primary-btn"
                onClick={onNewComplaint}
              >
                + New Complaint
              </button>
            </section>
          </>
        )}

        <div className="recent-complaints-section">
          <div className="recent-complaints-header">
            <div>
              <h3>Recent Complaints</h3>
              <p>Your latest complaint updates</p>
            </div>

            <button
              className="view-all-btn"
              onClick={() => setActiveSection("My Complaints")}
            >
              View All
            </button>
          </div>

          {complaints.length > 0 ? (
            <div className="recent-complaints-list">
              {complaints.slice(0, 5).map((item) => (
                <div className="recent-complaint-item" key={item.reference_id}>
                  <div className="recent-complaint-info">
                    <strong>{item.reference_id}</strong>
                    <span>{item.complaint_type}</span>
                  </div>

                  <span
                    className={`recent-complaint-status ${item.status?.toLowerCase().replace(/\s+/g, "-")
                      }`}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="recent-complaints-empty">
              <span>📋</span>
              <p>No complaints submitted yet.</p>
            </div>
          )}
        </div>


        {activeSection === "My Complaints" && (
          <section className="consumer-content-card complaints-section">
            <div>
              <h3>My Complaints</h3>
              <p>View and monitor your submitted complaints.</p>
            </div>

            {complaintsLoading ? (
              <p>Loading complaints...</p>
            ) : complaintsError ? (
              <p className="complaint-error">{complaintsError}</p>
            ) : complaints.length === 0 ? (
              <p>No complaints found in your account.</p>
            ) : (
              <div className="complaints-list">
                {complaints.map((item) => (
                  <div className="complaint-item" key={item.id}>
                    <div>
                      <strong>{item.reference_id}</strong>
                      <p>{item.complaint_type} · {item.district}</p>
                      <small>
                        {new Date(item.created_at).toLocaleDateString("en-IN")}
                      </small>
                    </div>

                    <span className="complaint-status">
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}


        {activeSection === "Track Complaint" && (
          <section className="consumer-content-card track-complaint-section">
            <div className="track-page-heading">
              <div className="track-heading-icon">🔍</div>
              <div>
                <h3>Track Your Complaint</h3>
                <p>
                  Enter your complaint details to view the latest status
                  and progress of your electricity service request.
                </p>
              </div>
            </div>

            <form
              className="track-complaint-form"
              onSubmit={handleTrackComplaint}
            >
              <div className="track-form-field">
                <label>Complaint Reference Number</label>
                <input
                  type="text"
                  value={trackReference}
                  onChange={(e) => setTrackReference(e.target.value)}
                  placeholder="Example: PG12345678"
                  required
                />
              </div>

              <div className="track-form-field">
                <label>Registered Mobile Number</label>
                <input
                  type="tel"
                  value={trackMobile}
                  onChange={(e) => setTrackMobile(e.target.value)}
                  placeholder="Enter 10-digit mobile number"
                  pattern="[0-9]{10}"
                  maxLength="10"
                  required
                />
              </div>

              <button
                type="submit"
                className="primary-btn track-submit-btn"
                disabled={trackLoading}
              >
                {trackLoading ? "Tracking..." : "Track Complaint →"}
              </button>
            </form>

            {trackError && (
              <p className="track-error">{trackError}</p>
            )}

            {trackedComplaint && (
              <div className="tracked-result">
                <h3>Complaint Details</h3>

                <div className="tracked-result-grid">
                  <div>
                    <label>Reference Number</label>
                    <p>{trackedComplaint.reference_id}</p>
                  </div>

                  <div>
                    <label>Complaint Type</label>
                    <p>{trackedComplaint.complaint_type}</p>
                  </div>

                  <div>
                    <label>District</label>
                    <p>{trackedComplaint.district}</p>
                  </div>

                  <div>
                    <label>Current Status</label>
                    <p className="tracked-status">
                      {trackedComplaint.status}
                    </p>
                  </div>

                  <div>
                    <label>Submitted Date</label>
                    <p>{trackedComplaint.created_at}</p>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}


        {activeSection === "My Profile" && (
          <section className="consumer-content-card profile-section">
            <h3>My Profile</h3>
            <p>View your registered account details.</p>

            <div className="profile-details">
              <div className="profile-avatar">
                {user.name?.charAt(0).toUpperCase()}
              </div>

              <div className="profile-field">
                <label>Full Name</label>
                <p>{user.name || "Not available"}</p>
              </div>

              <div className="profile-field">
                <label>Email Address</label>
                <p>{user.email || "Not available"}</p>
              </div>

              <div className="profile-field">
                <label>Account Type</label>
                <p>Consumer</p>
              </div>

              <div className="profile-field">
                <label>Account ID</label>
                <p>{user.id || "Not available"}</p>
              </div>
            </div>
          </section>
        )}


        {activeSection === "Complaint History" && (
          <section className="consumer-content-card complaints-section">
            <h3>Complaint History</h3>
            <p>View all your previously submitted electricity complaints.</p>

            {complaintsLoading ? (
              <p>Loading complaint history...</p>
            ) : complaintsError ? (
              <p className="complaint-error">{complaintsError}</p>
            ) : complaints.length === 0 ? (
              <p>No complaint history available yet.</p>
            ) : (
              <div className="complaints-list">
                {complaints.map((item) => (
                  <div className="complaint-item" key={item.id}>
                    <div>
                      <strong>{item.reference_id}</strong>
                      <p>{item.complaint_type} · {item.district}</p>
                      <small>
                        Submitted:{" "}
                        {new Date(item.created_at).toLocaleDateString("en-IN")}
                      </small>
                    </div>

                    <span className="complaint-status">
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeSection === "Notifications" && (
          <section className="consumer-content-card notifications-section">

            <div className="notifications-heading">
              <div>
                <h3>Notifications</h3>
                <p>Stay updated on your electricity complaints.</p>
              </div>

              <button
                className="notification-read-all"
                onClick={() =>
                  setReadNotifications(
                    notifications.map((item) => item.id)
                  )
                }
                disabled={unreadNotifications.length === 0}
              >
                Mark all as read
              </button>
            </div>

            <div className="notification-summary">
              <span>{unreadNotifications.length} Unread</span>
              <span>{notifications.length} Total Updates</span>
            </div>

            {complaintsLoading ? (
              <p>Loading notifications...</p>
            ) : complaintsError ? (
              <p className="complaint-error">{complaintsError}</p>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">
                <span>🔔</span>
                <h3>No Notifications Yet</h3>
                <p>Your complaint updates will appear here.</p>
              </div>
            ) : (
              <div className="notifications-list">
                {notifications.map((item) => {
                  const isRead = readNotifications.includes(item.id);

                  return (
                    <article
                      className={`notification-item ${isRead ? "read" : "unread"}`}
                      key={item.id}
                    >
                      <div className="notification-icon">🔔</div>

                      <div className="notification-body">
                        <div className="notification-title-row">
                          <h4>{item.title}</h4>
                          <span className="notification-status">
                            {item.status}
                          </span>
                        </div>

                        <p>{item.message}</p>

                        <small>
                          Reference: {item.id} ·{" "}
                          {new Date(item.created_at).toLocaleString("en-IN")}
                        </small>
                      </div>

                      <button
                        className="notification-mark-btn"
                        disabled={isRead}
                        onClick={() =>
                          setReadNotifications((previous) =>
                            previous.includes(item.id)
                              ? previous
                              : [...previous, item.id]
                          )
                        }
                      >
                        {isRead ? "Read ✓" : "Mark as read"}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}

          </section>
        )}


        {activeSection === "Settings" && (
          <section className="consumer-content-card settings-section">

            <div className="settings-heading">
              <h3>Account Settings</h3>
              <p>Manage your language and notification preferences.</p>
            </div>

            <div className="settings-group">
              <div className="settings-group-heading">
                <span>🌐</span>
                <div>
                  <h4>Language Preferences</h4>
                  <p>Choose your preferred display language.</p>
                </div>
              </div>

              <label className="settings-label">Select Language</label>

              <select
                className="settings-language-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </div>

            <div className="settings-group">
              <div className="settings-group-heading">
                <span>🔔</span>
                <div>
                  <h4>Notification Preferences</h4>
                  <p>Choose how you want to receive complaint updates.</p>
                </div>
              </div>

              {[
                {
                  key: "inApp",
                  title: "In-App Notifications",
                  description: "Receive updates inside your consumer dashboard."
                },
                {
                  key: "email",
                  title: "Email Notifications",
                  description: "Receive complaint updates through email."
                },
                {
                  key: "sms",
                  title: "SMS Notifications",
                  description: "Receive complaint updates through SMS."
                }
              ].map((item) => (
                <div className="settings-option" key={item.key}>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences[item.key]}
                    className={`settings-toggle ${preferences[item.key] ? "enabled" : ""
                      }`}
                    onClick={() => updatePreference(item.key)}
                    aria-label={`Toggle ${item.title}`}
                  >
                    <span />
                  </button>
                </div>
              ))}
            </div>

            <div className="settings-saved">
              <span>✓</span>
              Preferences are saved automatically.
            </div>

          </section>
        )}


        {activeSection !== "Overview" &&
          activeSection !== "My Complaints" &&
          activeSection !== "Track Complaint" &&
          activeSection !== "My Profile" &&
          activeSection !== "Complaint History" &&
          activeSection !== "Notifications" &&
          activeSection !== "Settings" &&
          (
            <section className="consumer-content-card">
              <h3>{activeSection}</h3>
              <p>This section is ready for its next feature integration.</p>
            </section>
          )}

      </main>
    </div>
  );
}

function PortalLogin({ role, onBack, onLoginSuccess }) {
  const titles = {
    consumer: "Consumer Login",
    officer: "Officer Login",
    admin: "Admin Login"
  };

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const endpoint = isRegister
        ? "/api/auth/register"
        : "/api/auth/login";

      const body = isRegister
        ? { name, email, mobile, password }
        : { email, password, role };
      console.log("Login role being sent:", role);
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}${endpoint}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        }
      );

      const data = await response.json();
      console.log("LOGIN DEBUG:", {
        email,
        role,
        status: response.status,
        response: data
      });

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
      }

      if (isRegister) {
        setMessage("Registration successful! Please login.");
        setIsRegister(false);
        setPassword("");
      } else {
        localStorage.setItem("powerguardToken", data.token);
        localStorage.setItem("powerguardUser", JSON.stringify(data.user));

        onLoginSuccess(data.user);
      }
    } catch (err) {
      setError(err.message || "Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="portal-page">
      <div className="portal-login-card">
        <button className="back-btn" onClick={onBack}>
          ← Back
        </button>

        <p className="section-label">POWERGUARD AI</p>

        <h1>
          {isRegister ? "Create Consumer Account" : titles[role]}
        </h1>

        <p>
          {isRegister
            ? "Register to manage your complaints."
            : "Sign in to access your portal."}
        </p>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <label>Full Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                required
              />

              <label>Mobile Number</label>
              <input
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="Enter mobile number"
                maxLength="10"
                required
              />
            </>
          )}

          <label>Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            minLength="8"
            required
          />

          {error && <p style={{ color: "red" }}>{error}</p>}
          {message && <p style={{ color: "green" }}>{message}</p>}

          <button
            className="primary-btn"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isRegister
                ? "Register"
                : "Login"}
          </button>
        </form>

        {role === "consumer" && (
          <p className="guest-note">
            {isRegister
              ? "Already have an account? "
              : "Don't have an account? "}

            <button
              type="button"
              className="back-btn"
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
                setMessage("");
              }}
            >
              {isRegister ? "Login" : "Register"}
            </button>
          </p>
        )}
      </div>
    </section>
  );
}




function OfficerDashboard({ user, onLogout }) {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [activeMenu, setActiveMenu] = useState("Dashboard");

  const fetchComplaints = async () => {
    try {
      const token = localStorage.getItem("powerguardToken");

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/officer/complaints`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load complaints");
      }

      setComplaints(data.complaints || []);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const updateComplaintStatus = async (complaintId, newStatus) => {
    try {
      setUpdatingId(complaintId);
      setMessage("");
      setError("");

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/officer/update-status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
          body: JSON.stringify({
            complaint_id: complaintId,
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status");
      }

      setMessage(`Complaint status updated to ${newStatus}.`);
      await fetchComplaints();
    } catch (err) {
      setError(err.message || "Status update failed");
    } finally {
      setUpdatingId(null);
    }
  };

  const pendingCount = complaints.filter(
    (c) =>
      !["in progress", "resolved", "closed"].includes(
        (c.status || "").toLowerCase()
      )
  ).length;

  const inProgressCount = complaints.filter(
    (c) => (c.status || "").toLowerCase() === "in progress"
  ).length;

  const resolvedCount = complaints.filter(
    (c) =>
      ["resolved", "closed"].includes((c.status || "").toLowerCase())
  ).length;

  const getSafetyClass = (priority) => {
    const value = (priority || "NORMAL").toUpperCase();

    if (value === "CRITICAL") return "officer-safety-critical";
    if (value === "HIGH") return "officer-safety-high";

    return "officer-safety-normal";
  };

  const getSLAClass = (priority) => {
    const value = (priority || "NORMAL").toUpperCase();

    if (value === "URGENT" || value === "CRITICAL") {
      return "officer-safety-critical";
    }

    if (value === "HIGH") {
      return "officer-safety-high";
    }

    return "officer-safety-normal";
  };


  return (
    <div className="staff-layout officer-layout">

      <aside className="staff-sidebar">
        <div className="staff-brand">
          <span className="staff-brand-icon">ϟ</span>
          <span>POWERGUARD AI</span>
        </div>

        <nav className="staff-navigation">
          {[
            { name: "Dashboard", icon: "▦" },
            { name: "Complaints", icon: "▣" }
          ].map(item => (
            <button
              key={item.name}
              className={activeMenu === item.name ? "staff-nav-active" : ""}
              onClick={() => setActiveMenu(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <button className="staff-logout" onClick={onLogout}>
          ⇥ Logout
        </button>
      </aside>

      <main className="staff-content">


        <header className="staff-page-heading">
          <div>
            <h2>Overview</h2>
            <p>PowerGuard AI / Officer Portal / Overview</p>
          </div>

          <div className="staff-user-info">
            <div className="staff-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || "O"}
            </div>
            <div>
              <strong>{user?.name || "Officer"}</strong>
              <span>Officer</span>
            </div>
          </div>
        </header>


        {activeMenu === "Dashboard" && (

          <>
            <section className="staff-welcome-banner">
              <div>
                <span className="staff-eyebrow">OFFICER DASHBOARD</span>
                <h1>Welcome back, {user?.name || "Officer"}!</h1>
                <p>
                  Manage your assigned electricity complaints and monitor
                  their resolution progress.
                </p>
              </div>

              <div className="staff-welcome-symbol">ϟ</div>
            </section>

            <div className="officer-stats">
              <div className="officer-stat">
                <h3>Assigned Complaints</h3>
                <strong>{loading ? "..." : complaints.length}</strong>
              </div>

              <div className="officer-stat">
                <h3>Pending Complaints</h3>
                <strong>{loading ? "..." : pendingCount}</strong>
              </div>

              <div className="officer-stat">
                <h3>In Progress</h3>
                <strong>{loading ? "..." : inProgressCount}</strong>
              </div>

              <div className="officer-stat">
                <h3>Resolved</h3>
                <strong>{loading ? "..." : resolvedCount}</strong>
              </div>
            </div>

            {complaints.some(
              (c) => (c.safety_priority || "").toUpperCase() === "CRITICAL"
            ) && (
                <div className="officer-critical-alert">
                  <div>
                    <strong>⚠ Critical Safety Complaints</strong>
                    <p>
                      {complaints.filter(
                        (c) =>
                          (c.safety_priority || "").toUpperCase() === "CRITICAL" &&
                          !["resolved", "closed"].includes(
                            (c.status || "").toLowerCase()
                          )
                      ).length} unresolved critical safety complaint(s) require urgent attention.
                    </p>
                  </div>

                  <button onClick={() => setActiveMenu("Complaints")}>
                    Review Now →
                  </button>
                </div>
              )}



            <section className="officer-recent-panel">
              <div className="officer-recent-header">
                <div>
                  <h2>Recent Activity</h2>
                  <p>Latest complaints assigned to you</p>
                </div>

                <button
                  className="staff-primary-btn"
                  onClick={() => setActiveMenu("Complaints")}
                >
                  View All Complaints →
                </button>
              </div>

              {loading ? (
                <p>Loading recent activity...</p>
              ) : complaints.length === 0 ? (
                <p className="officer-recent-empty">
                  No complaints assigned yet.
                </p>
              ) : (
                <div className="officer-recent-list">
                  {complaints.slice(0, 4).map((complaint) => (
                    <div
                      className="officer-recent-item"
                      key={complaint.id}
                    >
                      <div className="officer-recent-icon">ϟ</div>

                      <div className="officer-recent-info">
                        <strong>{complaint.reference_id}</strong>
                        <span>{complaint.complaint_type}</span>
                        <small>
                          {complaint.district || "District unavailable"}
                        </small>
                      </div>

                      <div className="officer-recent-meta">
                        <span className="officer-status">
                          {complaint.status}
                        </span>

                        <span
                          className={`officer-safety-badge ${getSafetyClass(complaint.safety_priority)
                            }`}
                        >
                          {complaint.safety_priority || "NORMAL"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

          </>

        )}

        {activeMenu === "Complaints" && (
          <section className="officer-complaints">
            <h1>Complaint Management</h1>
            <p>View AI insights and update complaint status.</p>

            {message && <p className="officer-success">{message}</p>}

            {loading ? (
              <p>Loading complaints...</p>
            ) : error ? (
              <p className="officer-error">{error}</p>
            ) : complaints.length === 0 ? (
              <p>No complaints have been assigned to you yet.</p>
            ) : (
              <div className="officer-table-wrapper">
                <table className="officer-table">
                  <thead>
                    <tr>
                      <th>Reference ID</th>
                      <th>Consumer</th>
                      <th>District</th>
                      <th>Complaint Type</th>
                      <th>Status</th>
                      <th>AI Category</th>
                      <th>Category Confidence</th>
                      <th>Suggested Office</th>
                      <th>Office Confidence</th>
                      <th>Estimated Resolution</th>
                      <th>Safety Priority</th>
                      <th>Deadline Breach Risk</th>
                      <th>SLA Deadline</th>
                      <th>SLA Priority</th>
                      <th>SLA Message</th>
                      <th>Review Required</th>
                      <th>Date</th>
                      <th>Update Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {complaints.map(complaint => {
                      const status = (complaint.status || "").toLowerCase();
                      const isUpdating = updatingId === complaint.id;

                      return (
                        <tr key={complaint.id}>
                          <td>{complaint.reference_id}</td>
                          <td>{complaint.name}</td>
                          <td>{complaint.district}</td>
                          <td>{complaint.complaint_type}</td>
                          <td>
                            <span className="officer-status">
                              {complaint.status}
                            </span>
                          </td>
                          <td>{complaint.predicted_category || "Not available"}</td>
                          <td>
                            {complaint.category_confidence != null
                              ? `${Number(complaint.category_confidence).toFixed(2)}%`
                              : "—"}
                          </td>
                          <td>{complaint.suggested_office || "—"}</td>
                          <td>
                            {complaint.office_confidence != null
                              ? `${Number(complaint.office_confidence).toFixed(2)}%`
                              : "—"}
                          </td>
                          <td>
                            {complaint.estimated_resolution_hours != null
                              ? `${Number(complaint.estimated_resolution_hours).toFixed(2)} hours`
                              : "—"}
                          </td>
                          <td>
                            <span className={`officer-safety-badge ${getSafetyClass(complaint.safety_priority)}`}>
                              {complaint.safety_priority || "NOT AVAILABLE"}
                            </span>
                          </td>
                          <td>
                            {complaint.deadline_risk != null
                              ? `${Number(complaint.deadline_risk).toFixed(2)}%`
                              : "—"}
                          </td>
                          <td>
                            {complaint.sla_deadline
                              ? new Date(complaint.sla_deadline).toLocaleDateString()
                              : "—"}
                          </td>
                          <td>
                            <span className={`officer-sla-badge ${getSLAClass(complaint.sla_priority)}`}>
                              {complaint.sla_priority || "NOT AVAILABLE"}
                            </span>
                          </td>
                          <td>
                            {complaint.sla_message || "—"}
                          </td>
                          <td>
                            {complaint.review_required == null
                              ? "—"
                              : Number(complaint.review_required) === 1
                                ? "Yes"
                                : "No"}
                          </td>
                          <td>
                            {complaint.created_at
                              ? new Date(complaint.created_at).toLocaleDateString()
                              : "—"}
                          </td>
                          <td>
                            <div className="officer-actions">
                              {["assigned", "in progress"].includes(status) && (
                                <>
                                  {status === "assigned" && (
                                    <button
                                      className="officer-progress-btn"
                                      disabled={isUpdating}
                                      onClick={() => updateComplaintStatus(complaint.id, "In Progress")}
                                    >
                                      {isUpdating ? "Updating..." : "Start"}
                                    </button>
                                  )}
                                  <button
                                    className="officer-resolve-btn"
                                    disabled={isUpdating}
                                    onClick={() => updateComplaintStatus(complaint.id, "Resolved")}
                                  >
                                    {isUpdating ? "Updating..." : "Resolve"}
                                  </button>
                                </>
                              )}
                              {["resolved", "closed"].includes(status) && (
                                <span>Completed</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {["Field Reports", "Consumers", "Support", "Profile"].includes(activeMenu) && (
          <section className="staff-panel">
            <h1>{activeMenu}</h1>
            <p>This section is ready for its feature integration.</p>
          </section>
        )}

      </main>
    </div>
  );
}

function AdminDashboard({ user, onLogout }) {
  const [complaints, setComplaints] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [selectedOfficers, setSelectedOfficers] = useState({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState("");
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [adminOfficers, setAdminOfficers] = useState([]);
  const [officersLoading, setOfficersLoading] = useState(false);
  const [officerSearch, setOfficerSearch] = useState("");
  const [showOfficerForm, setShowOfficerForm] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [newOfficer, setNewOfficer] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
  });
  const [showAdminForm, setShowAdminForm] = useState(false);

  const [newAdmin, setNewAdmin] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
  });
  const [creatingOfficer, setCreatingOfficer] = useState(false);
  const [adminProfile, setAdminProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [passwordData, setPasswordData] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);

  const [passwordLoading, setPasswordLoading] = useState(false);

  const totalComplaints = complaints.length;


  const resolvedComplaints = complaints.filter(
    (c) => ["Resolved", "Closed"].includes(c.status)
  ).length;

  const assignedComplaints = complaints.filter(
    (c) =>
      c.assigned_officer_id != null ||
      ["Assigned", "In Progress", "Resolved", "Closed"].includes(c.status)
  ).length;

  const unassignedComplaints = totalComplaints - assignedComplaints;
  const fetchAnalytics = async () => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/analytics`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load analytics");
      }

      setAnalytics(data);
      setAnalyticsError("");
    } catch (error) {
      setAnalyticsError(error.message);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const fetchUsers = async () => {
    setUsersLoading(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/users`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
        }
      );

      const data = await response.json();
      console.log("ADMIN USERS API:", response.status, data);

      if (response.ok && data.status === "success") {
        setUsers(data.users || []);
      } else {
        setMessage(data.message || "Unable to load users");
      }
    } catch (error) {
      console.error("Fetch users error:", error);
      setMessage("Unable to connect to server");
    } finally {
      setUsersLoading(false);
    }
  };
  const fetchAdminOfficers = async () => {
    setOfficersLoading(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/officers`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
        }
      );

      const data = await response.json();
      console.log("ADMIN OFFICERS API:", response.status, data);

      if (response.ok && data.status === "success") {
        setAdminOfficers(data.officers || []);
      } else {
        setMessage(data.message || "Unable to load officers");
      }
    } catch (error) {
      console.error("Fetch officers error:", error);
      setMessage("Unable to connect to server");
    } finally {
      setOfficersLoading(false);
    }
  };
  const handleCreateOfficer = async (e) => {
    e.preventDefault();
    setCreatingOfficer(true);
    setMessage("");

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/create-officer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
          body: JSON.stringify(newOfficer),
        }
      );

      const data = await response.json();

      if (response.ok && data.status === "success") {
        setMessage(data.message);
        setNewOfficer({
          name: "",
          email: "",
          mobile: "",
          password: "",
        });
        setShowOfficerForm(false);
        fetchAdminOfficers();
      } else {
        setMessage(data.message || "Unable to create officer");
      }
    } catch (error) {
      console.error("Create officer error:", error);
      setMessage("Unable to connect to server");
    } finally {
      setCreatingOfficer(false);
    }
  };
  const createAdmin = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/create-admin`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
          body: JSON.stringify(newAdmin),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to create admin account");
        return;
      }

      setMessage("Admin account created successfully");
      setNewAdmin({
        name: "",
        email: "",
        mobile: "",
        password: "",
      });
      setShowAdminForm(false);
    } catch (error) {
      setMessage("Server connection failed");
    }
  };
  const updateOfficerStatus = async (officerId, isActive) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/officers/${officerId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
          body: JSON.stringify({ is_active: isActive }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to update officer status");
        return;
      }

      setMessage(data.message);
      fetchAdminOfficers();
    } catch (error) {
      console.error("Officer status error:", error);
      setMessage("Unable to connect to server");
    }
  };

  const removeOfficer = async (officerId, officerName) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${officerName}?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/officers/${officerId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to remove officer");
        return;
      }

      setMessage(data.message);
      fetchAdminOfficers();
    } catch (error) {
      console.error("Remove officer error:", error);
      setMessage("Unable to connect to server");
    }
  };
  const fetchAdminProfile = async () => {
    setProfileLoading(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/profile`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok && data.status === "success") {
        setAdminProfile(data.admin);
      } else {
        setMessage(data.message || "Unable to load admin profile");
      }
    } catch (error) {
      console.error("Admin profile error:", error);
      setMessage("Unable to connect to server");
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangeAdminPassword = async (e) => {
    e.preventDefault();

    if (passwordData.new_password !== passwordData.confirm_password) {
      setMessage("New password and confirm password do not match");
      return;
    }

    if (passwordData.new_password.length < 8) {
      setMessage("New password must contain at least 8 characters");
      return;
    }

    setPasswordLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/change-password`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
          body: JSON.stringify({
            current_password: passwordData.current_password,
            new_password: passwordData.new_password,
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.status === "success") {
        setMessage(data.message);
        setPasswordData({
          current_password: "",
          new_password: "",
          confirm_password: "",
        });
      } else {
        setMessage(data.message || "Unable to change password");
      }
    } catch (error) {
      console.error("Change password error:", error);
      setMessage("Unable to connect to server");
    } finally {
      setPasswordLoading(false);
    }
  };


  const downloadAdminReport = async () => {
    try {
      setMessage("");

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/export-reports`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        setMessage(errorData.message || "Report download failed");
        return;
      }

      const blob = await response.blob();

      if (blob.size === 0) {
        setMessage("The report contains no downloadable data.");
        return;
      }

      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = "powerguard_complaint_report.csv";
      link.style.display = "none";

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => {
        window.URL.revokeObjectURL(downloadUrl);
      }, 1000);

      setMessage("Complaint report downloaded successfully!");

    } catch (error) {
      console.error("Report download error:", error);
      setMessage("Unable to download report. Check backend connection.");
    }
  };


  const updateUserStatus = async (userId, isActive) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/users/${userId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
          body: JSON.stringify({ is_active: isActive }),
        }
      );

      const data = await response.json();

      if (response.ok && data.status === "success") {
        setMessage(data.message);
        fetchUsers();
      } else {
        setMessage(data.message || "Unable to update account");
      }
    } catch (error) {
      console.error("Update user status error:", error);
      setMessage("Unable to connect to server");
    }
  };
  const fetchAdminData = async () => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/complaints`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load admin data");
      }

      setComplaints(data.complaints || []);
      setOfficers(data.officers || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
    fetchAnalytics();
    fetchUsers();
    fetchAdminOfficers();
    fetchAdminProfile();

  }, []);

  const assignComplaint = async (complaintId) => {
    const officerId = selectedOfficers[complaintId];

    if (!officerId) {
      setMessage("Please select an officer first.");
      return;
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/assign-complaint`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
          body: JSON.stringify({
            complaint_id: complaintId,
            officer_id: officerId,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Assignment failed");
      }

      setMessage("Complaint assigned successfully!");
      await fetchAdminData();
    } catch (error) {
      setMessage(error.message);
    }
  };
  const fetchNotifications = async () => {
    try {
      setNotificationsLoading(true);
      setNotificationError("");

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/notifications`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load notifications");
      }

      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch (error) {
      setNotificationError(error.message);
    } finally {
      setNotificationsLoading(false);
    }
  };

  const markNotificationRead = async (notificationId) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/notifications/${notificationId}/read`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update notification");
      }

      await fetchNotifications();
    } catch (error) {
      setNotificationError(error.message);
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/notifications/read-all`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update notifications");
      }

      await fetchNotifications();
    } catch (error) {
      setNotificationError(error.message);
    }
  };

  const deleteNotification = async (notificationId) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/notifications/${notificationId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("powerguardToken")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete notification");
      }

      await fetchNotifications();
    } catch (error) {
      setNotificationError(error.message);
    }
  };
  useEffect(() => {
    if (activeMenu === "Notifications") {
      fetchNotifications();
    }
  }, [activeMenu]);

  return (
    <div className="staff-layout admin-layout">

      {/* ADMIN SIDEBAR */}
      <aside className="staff-sidebar">
        <div className="staff-brand">
          <span className="staff-brand-icon">ϟ</span>
          <span>POWERGUARD AI</span>
        </div>

        <nav className="staff-navigation">
          {[
            { name: "Dashboard", icon: "▦" },
            { name: "Complaints", icon: "▣" },
            { name: "Manage Users", icon: "♙" },
            { name: "Manage Officers", icon: "♟" },
            { name: "System Settings", icon: "⚙" },
            { name: "Profile", icon: "♙" },
            { name: "Analytics", icon: "▥" },
            { name: "Reports", icon: "▤" },
            { name: "Notifications", icon: "♧" }
          ].map(item => (
            <button
              key={item.name}
              className={activeMenu === item.name ? "staff-nav-active" : ""}
              onClick={() => setActiveMenu(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <button className="staff-logout" onClick={onLogout}>
          ⇥ Logout
        </button>
      </aside>

      {/* ADMIN MAIN CONTENT */}
      <main className="staff-content">

        {/* PAGE HEADING */}
        <header className="staff-page-heading">
          <div>
            <h2>
              {activeMenu === "Dashboard" ? "Overview" : activeMenu}
            </h2>
            <p>PowerGuard AI / Admin Portal / {activeMenu}</p>
          </div>

          <div className="staff-user-info">
            <div className="staff-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || "A"}
            </div>
            <div>
              <strong>{user?.name || "Admin"}</strong>
              <span>Administrator</span>
            </div>
          </div>
        </header>

        {/* DASHBOARD OVERVIEW */}
        {activeMenu === "Dashboard" && (
          <>
            <section className="staff-welcome-banner">
              <div>
                <span className="staff-eyebrow">ADMIN DASHBOARD</span>
                <h1>Welcome back, {user?.name || "Admin"}!</h1>
                <p>
                  Monitor consumer grievances, manage officers and
                  oversee electricity complaint resolution.
                </p>
              </div>
              <div className="staff-welcome-symbol">ϟ</div>
            </section>

            <div className="admin-stats">
              <div className="admin-stat">
                <h3>Total Complaints</h3>
                <strong>{loading ? "..." : complaints.length}</strong>
              </div>

              <div className="admin-stat">
                <h3>Available Officers</h3>
                <strong>{loading ? "..." : officers.length}</strong>
              </div>

              <div className="admin-stat">
                <h3>Assigned</h3>
                <strong>
                  {loading
                    ? "..."
                    : complaints.filter(c => c.assigned_officer_id).length}
                </strong>
              </div>

              <div className="admin-stat">
                <h3>Unassigned</h3>
                <strong>
                  {loading
                    ? "..."
                    : complaints.filter(c => !c.assigned_officer_id).length}
                </strong>
              </div>
            </div>

            <section className="staff-panel">
              <h2>Recent Activity</h2>
              <p>
                {loading
                  ? "Loading complaint activity..."
                  : `There are ${complaints.length} recorded complaints and ${officers.length} active officers.`}
              </p>

              <button
                className="staff-primary-btn"
                onClick={() => setActiveMenu("Complaints")}
              >
                Manage Complaints →
              </button>
            </section>
          </>
        )}

        {/* COMPLAINT MANAGEMENT */}
        {activeMenu === "Complaints" && (
          <section className="admin-complaints">
            <h1>Complaint Management</h1>
            <p>Review complaints and assign them to available officers.</p>

            {message && <p className="admin-message">{message}</p>}

            {loading ? (
              <p>Loading complaints...</p>
            ) : complaints.length === 0 ? (
              <p>No complaints found.</p>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Reference ID</th>
                      <th>Consumer</th>
                      <th>District</th>
                      <th>Complaint Type</th>
                      <th>Status</th>
                      <th>Assign Officer</th>
                    </tr>
                  </thead>

                  <tbody>
                    {complaints.map(complaint => (
                      <tr key={complaint.id}>
                        <td>{complaint.reference_id}</td>
                        <td>{complaint.name}</td>
                        <td>{complaint.district}</td>
                        <td>{complaint.complaint_type}</td>
                        <td>{complaint.status}</td>
                        <td>
                          <select
                            value={
                              selectedOfficers[complaint.id] ||
                              complaint.assigned_officer_id || ""
                            }
                            onChange={e =>
                              setSelectedOfficers({
                                ...selectedOfficers,
                                [complaint.id]: e.target.value,
                              })
                            }
                          >
                            <option value="">Select Officer</option>
                            {officers.map(officer => (
                              <option key={officer.id} value={officer.id}>
                                {officer.name}
                              </option>
                            ))}
                          </select>

                          <button
                            onClick={() => assignComplaint(complaint.id)}
                          >
                            Assign
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ANALYTICS */}
        {activeMenu === "Analytics" && (
          <section className="admin-analytics">
            <h1>Analytics Dashboard</h1>
            <p>Insights from recorded consumer complaints and AI predictions.</p>

            {analyticsLoading ? (
              <p>Loading analytics...</p>
            ) : analyticsError ? (
              <p className="admin-message">{analyticsError}</p>
            ) : analytics ? (
              <div className="analytics-grid">

                <div className="analytics-card">
                  <h3>Complaint Category Statistics</h3>
                  {analytics.category_stats?.length ? (
                    analytics.category_stats.map((item, index) => {
                      const max = Math.max(
                        ...analytics.category_stats.map(x => Number(x.total) || 0),
                        1
                      );
                      return (
                        <div className="analytics-bar-item" key={index}>
                          <div className="analytics-bar-label">
                            <span>{item.category || "Unknown"}</span>
                            <strong>{item.total}</strong>
                          </div>
                          <div className="analytics-bar-track">
                            <div
                              className="analytics-bar-fill"
                              style={{ width: `${Number(item.total) / max * 100}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : <p>No category data available.</p>}
                </div>

                <div className="analytics-card">
                  <h3>Complaint Status Overview</h3>
                  {analytics.status_stats?.length ? (
                    analytics.status_stats.map((item, index) => {
                      const max = Math.max(
                        ...analytics.status_stats.map(x => Number(x.total) || 0),
                        1
                      );
                      return (
                        <div className="analytics-bar-item" key={index}>
                          <div className="analytics-bar-label">
                            <span>{item.status || "Unknown"}</span>
                            <strong>{item.total}</strong>
                          </div>
                          <div className="analytics-bar-track">
                            <div
                              className="analytics-bar-fill"
                              style={{ width: `${Number(item.total) / max * 100}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : <p>No status data available.</p>}
                </div>

                <div className="analytics-card">
                  <h3>District-wise Complaints</h3>
                  {analytics.district_stats?.length ? (
                    analytics.district_stats.map((item, index) => {
                      const max = Math.max(
                        ...analytics.district_stats.map(x => Number(x.total) || 0),
                        1
                      );
                      return (
                        <div className="analytics-bar-item" key={index}>
                          <div className="analytics-bar-label">
                            <span>{item.district || "Unknown"}</span>
                            <strong>{item.total}</strong>
                          </div>
                          <div className="analytics-bar-track">
                            <div
                              className="analytics-bar-fill"
                              style={{ width: `${Number(item.total) / max * 100}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : <p>No district data available.</p>}
                </div>

                <div className="analytics-card analytics-officer-card">
                  <h3>Officer Workload & Performance</h3>
                  {analytics.officer_stats?.length ? (
                    <div className="analytics-table-wrapper">
                      <table className="analytics-table">
                        <thead>
                          <tr>
                            <th>Officer</th>
                            <th>Assigned</th>
                            <th>In Progress</th>
                            <th>Resolved</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analytics.officer_stats.map(item => (
                            <tr key={item.officer_id}>
                              <td>{item.officer_name}</td>
                              <td>{item.assigned_complaints ?? 0}</td>
                              <td>{item.in_progress_complaints ?? 0}</td>
                              <td>{item.resolved_complaints ?? 0}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : <p>No officer data available.</p>}
                </div>

                <div className="analytics-card">
                  <h3>Safety Priority Distribution</h3>
                  {analytics.safety_stats?.length ? (
                    analytics.safety_stats.map((item, index) => {
                      const max = Math.max(
                        ...analytics.safety_stats.map(x => Number(x.total) || 0),
                        1
                      );
                      return (
                        <div className="analytics-bar-item" key={index}>
                          <div className="analytics-bar-label">
                            <span>{item.priority || "Unknown"}</span>
                            <strong>{item.total}</strong>
                          </div>
                          <div className="analytics-bar-track">
                            <div
                              className="analytics-bar-fill"
                              style={{ width: `${Number(item.total) / max * 100}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : <p>No safety data available.</p>}
                </div>

              </div>
            ) : (
              <p>No analytics data available.</p>
            )}
          </section>
        )}

        {/* OTHER ADMIN PAGES */}
        {activeMenu === "Manage Users" && (
          <section className="admin-section">
            <div className="admin-section-header">
              <div>
                <h2>Registered Consumers</h2>
                <p>View and manage consumer accounts</p>
              </div>

              {showAdminForm && (
                <form className="admin-create-form" onSubmit={createAdmin}>
                  <div className="admin-create-form-header">
                    <div>
                      <h3>Create Admin Account</h3>
                      <p>Add a new administrator to the POWERGUARD system.</p>
                    </div>
                    <span className="admin-form-tag">ADMIN ACCESS</span>
                  </div>

                  <div className="admin-create-form-grid">
                    <div className="admin-form-field">
                      <label>Full Name</label>
                      <input
                        type="text"
                        placeholder="Enter full name"
                        value={newAdmin.name}
                        onChange={(e) =>
                          setNewAdmin({ ...newAdmin, name: e.target.value })
                        }
                        required
                      />
                    </div>

                    <div className="admin-form-field">
                      <label>Email Address</label>
                      <input
                        type="email"
                        placeholder="Enter email address"
                        value={newAdmin.email}
                        onChange={(e) =>
                          setNewAdmin({ ...newAdmin, email: e.target.value })
                        }
                        required
                      />
                    </div>

                    <div className="admin-form-field">
                      <label>Mobile Number</label>
                      <input
                        type="tel"
                        placeholder="Enter 10-digit mobile number"
                        maxLength={10}
                        value={newAdmin.mobile}
                        onChange={(e) =>
                          setNewAdmin({ ...newAdmin, mobile: e.target.value })
                        }
                        required
                      />
                    </div>

                    <div className="admin-form-field">
                      <label>Password</label>
                      <input
                        type="password"
                        placeholder="Minimum 8 characters"
                        minLength={8}
                        value={newAdmin.password}
                        onChange={(e) =>
                          setNewAdmin({ ...newAdmin, password: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="admin-create-form-actions">
                    <button
                      type="button"
                      className="admin-form-cancel"
                      onClick={() => setShowAdminForm(false)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="admin-form-submit">
                      + Create Admin
                    </button>
                  </div>
                </form>
              )}

            </div>
            <div className="admin-users-toolbar">
              <span className="admin-count">{users.length} Consumers</span>
              <button
                className="staff-primary-btn"
                onClick={() => setShowAdminForm(!showAdminForm)}
              >
                {showAdminForm ? "Cancel" : "+ Create Admin"}
              </button>
            </div>

            <input
              type="text"
              className="admin-search"
              placeholder="Search by name, email or mobile..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />

            {usersLoading ? (
              <p>Loading consumers...</p>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Mobile</th>
                      <th>Account Status</th>
                      <th>Joined Date</th>
                      <th>Action</th>

                    </tr>
                  </thead>

                  <tbody>
                    {users
                      .filter((u) =>
                        `${u.name} ${u.email} ${u.mobile}`
                          .toLowerCase()
                          .includes(userSearch.toLowerCase())
                      )
                      .map((u) => (
                        <tr key={u.id}>
                          <td>{u.id}</td>
                          <td>{u.name}</td>
                          <td>{u.email}</td>
                          <td>{u.mobile}</td>
                          <td>
                            <span className={`status-badge ${u.is_active ? "active" : "inactive"}`}>
                              {u.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td>
                            {u.created_at
                              ? new Date(u.created_at).toLocaleDateString()
                              : "-"}
                          </td>
                          <td>
                            <button
                              className={`user-action-btn ${u.is_active ? "deactivate" : "activate"}`}
                              onClick={() => updateUserStatus(u.id, !u.is_active)}
                            >
                              {u.is_active ? "Deactivate" : "Activate"}
                            </button>


                          </td>
                        </tr>
                      ))}

                    {users.length === 0 && (
                      <tr>
                        <td colSpan="7">No registered consumers found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
        {activeMenu === "Manage Officers" && (
          <section className="admin-section">
            <div className="admin-section-header">
              <div>
                <h2>Registered Officers</h2>
                <p>View and manage electricity department officers</p>
              </div>

              <span className="admin-count">
                {adminOfficers.length} Officers
              </span>
              <button
                className="admin-create-btn"
                onClick={() => setShowOfficerForm(!showOfficerForm)}
              >
                {showOfficerForm ? "Cancel" : "+ Add Officer"}
              </button>
            </div>
            {showOfficerForm && (
              <form
                className="officer-form"
                onSubmit={handleCreateOfficer}
                autoComplete="off"
              >
                <h3>Create New Officer Account</h3>

                <div className="officer-form-grid">
                  <input
                    type="text"
                    placeholder="Officer Name"
                    value={newOfficer.name}
                    onChange={(e) =>
                      setNewOfficer({ ...newOfficer, name: e.target.value })
                    }
                    required
                  />

                  <input
                    type="email"
                    placeholder="Email Address"
                    value={newOfficer.email}
                    onChange={(e) =>
                      setNewOfficer({ ...newOfficer, email: e.target.value })
                    }
                    required
                  />

                  <input
                    type="tel"
                    placeholder="Mobile Number"
                    value={newOfficer.mobile}
                    onChange={(e) =>
                      setNewOfficer({ ...newOfficer, mobile: e.target.value })
                    }
                    required
                  />

                  <input
                    type="password"
                    placeholder="Initial Password (minimum 8 characters)"
                    minLength="8"
                    value={newOfficer.password}
                    onChange={(e) =>
                      setNewOfficer({ ...newOfficer, password: e.target.value })
                    }
                    required
                  />
                </div>

                <button type="submit" disabled={creatingOfficer}>
                  {creatingOfficer ? "Creating..." : "Create Officer"}
                </button>
              </form>
            )}

            <input
              type="text"
              className="admin-search"
              placeholder="Search by name, email or mobile..."
              value={officerSearch}
              onChange={(e) => setOfficerSearch(e.target.value)}
            />

            {officersLoading ? (
              <p>Loading officers...</p>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Mobile</th>
                      <th>Account Status</th>
                      <th>Joined Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {adminOfficers
                      .filter((o) =>
                        `${o.name} ${o.email} ${o.mobile}`
                          .toLowerCase()
                          .includes(officerSearch.toLowerCase())
                      )
                      .map((o) => (
                        <tr key={o.id}>
                          <td>{o.id}</td>
                          <td>{o.name}</td>
                          <td>{o.email}</td>
                          <td>{o.mobile}</td>
                          <td>
                            <span className={`status-badge ${o.is_active ? "active" : "inactive"}`}>
                              {o.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td>
                            {o.created_at
                              ? new Date(o.created_at).toLocaleDateString()
                              : "-"}
                          </td>
                          <td>
                            <div className="officer-actions">
                              <button
                                className={o.is_active ? "deactivate-btn" : "activate-btn"}
                                onClick={() => updateOfficerStatus(o.id, !Boolean(o.is_active))}
                              >
                                {o.is_active ? "Deactivate" : "Activate"}
                              </button>

                              <button
                                className="remove-officer-btn"
                                onClick={() => removeOfficer(o.id, o.name)}
                              >
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                    {adminOfficers.length === 0 && (
                      <tr>
                        <td colSpan="6">No officers found.</td>

                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeMenu === "Notifications" && (
          <div className="admin-notifications-page">
            <div className="admin-notifications-header">
              <div>
                <h2>Notifications</h2>
                <p>Stay updated on complaints and important alerts.</p>
              </div>

              <button
                className="admin-mark-all-btn"
                onClick={markAllNotificationsRead}
                disabled={unreadCount === 0}
              >
                Mark All as Read
              </button>
            </div>

            <div className="admin-notification-stats">
              <div className="admin-notification-stat">
                <span>Total Notifications</span>
                <strong>{notifications.length}</strong>
              </div>

              <div className="admin-notification-stat">
                <span>Unread Notifications</span>
                <strong>{unreadCount}</strong>
              </div>

              <div className="admin-notification-stat">
                <span>Read Notifications</span>
                <strong>{notifications.length - unreadCount}</strong>
              </div>
            </div>

            {notificationError && (
              <div className="admin-notification-error">
                {notificationError}
              </div>
            )}

            {notificationsLoading ? (
              <div className="admin-notification-empty">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="admin-notification-empty">
                <div className="admin-notification-empty-icon">🔔</div>
                <h3>No Notifications Yet</h3>
                <p>New complaint alerts and important updates will appear here.</p>
              </div>
            ) : (
              <div className="admin-notification-list">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`admin-notification-item ${notification.is_read ? "read" : "unread"
                      }`}
                  >
                    <div className="admin-notification-icon">
                      {notification.notification_type === "critical"
                        ? "🚨"
                        : notification.notification_type === "warning"
                          ? "⚠️"
                          : "🔔"}
                    </div>

                    <div className="admin-notification-content">
                      <div className="admin-notification-title-row">
                        <h3>{notification.title}</h3>

                        {!notification.is_read && (
                          <span className="admin-unread-label">NEW</span>
                        )}
                      </div>

                      <p>{notification.message}</p>

                      <div className="admin-notification-meta">
                        <span>
                          {notification.created_at
                            ? new Date(notification.created_at).toLocaleString()
                            : "Date unavailable"}
                        </span>

                        {notification.complaint_id && (
                          <span>
                            Complaint ID: {notification.complaint_id}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="admin-notification-actions">
                      {!notification.is_read && (
                        <button
                          className="admin-notification-read-btn"
                          onClick={() => markNotificationRead(notification.id)}
                        >
                          Mark Read
                        </button>
                      )}

                      <button
                        className="admin-notification-delete-btn"
                        onClick={() => {
                          if (window.confirm("Delete this notification?")) {
                            deleteNotification(notification.id);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ADMIN PROFILE */}
        {activeMenu === "Profile" && (
          <section className="admin-section">
            <div className="admin-section-header">
              <div>
                <h2>Admin Profile</h2>
                <p>View your administrator account information.</p>
              </div>
            </div>

            {profileLoading ? (
              <p>Loading profile...</p>
            ) : adminProfile ? (
              <div className="admin-profile-card">
                <div className="admin-profile-avatar">
                  {adminProfile.name?.charAt(0).toUpperCase()}
                </div>

                <h3>{adminProfile.name}</h3>
                <span className="admin-role-label">Administrator</span>

                <div className="admin-profile-details">
                  <div>
                    <label>Full Name</label>
                    <p>{adminProfile.name}</p>
                  </div>
                  <div>
                    <label>Email Address</label>
                    <p>{adminProfile.email}</p>
                  </div>
                  <div>
                    <label>Mobile Number</label>
                    <p>{adminProfile.mobile || "Not provided"}</p>
                  </div>
                  <div>
                    <label>Account Role</label>
                    <p>Administrator</p>
                  </div>
                  <div>
                    <label>Account Created</label>
                    <p>
                      {adminProfile.created_at
                        ? new Date(adminProfile.created_at).toLocaleDateString()
                        : "Not available"}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p>Unable to load admin profile.</p>
            )}
          </section>
        )}

        {/* ADMIN SYSTEM SETTINGS */}
        {activeMenu === "System Settings" && (
          <section className="admin-section">
            <div className="admin-section-header">
              <div>
                <h2>System Settings</h2>
                <p>Manage administrator account security.</p>
              </div>
            </div>

            <div className="admin-settings-card">
              <h3>Change Password</h3>
              <p>Update your password to keep your account secure.</p>

              <form
                className="admin-password-form"
                onSubmit={handleChangeAdminPassword}
                autoComplete="off"
              >
                <label>Current Password</label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={passwordData.current_password}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      current_password: e.target.value,
                    })
                  }
                  placeholder="Enter current password"
                  required
                />

                <label>New Password</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={passwordData.new_password}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      new_password: e.target.value,
                    })
                  }
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                />

                <label>Confirm New Password</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={passwordData.confirm_password}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      confirm_password: e.target.value,
                    })
                  }
                  placeholder="Re-enter new password"
                  minLength={8}
                  required
                />

                <button type="submit" disabled={passwordLoading}>
                  {passwordLoading ? "Updating..." : "Update Password"}
                </button>
              </form>
            </div>
          </section>
        )}

        {/* ADMIN REPORTS */}
        {activeMenu === "Reports" && (
          <section className="admin-section">
            <div className="admin-section-header">
              <div>
                <h2>Reports & Downloads</h2>
                <p>Download official complaint records from PowerGuard AI.</p>
              </div>
            </div>

            <div className="admin-report-card">
              <div className="admin-report-icon">▤</div>

              <div className="admin-report-info">
                <h3>Consumer Complaint Report</h3>
                <p>
                  Export complaint reference, district, complaint type,
                  status, assigned officer and submission date.
                </p>
                <span>CSV format · Live database records</span>
              </div>

              <button
                className="admin-report-download"
                onClick={downloadAdminReport}
              >
                ↓ Download CSV
              </button>
            </div>
            <div className="admin-report-summary">
              <div className="admin-report-card">
                <h3>Total Complaints</h3>
                <p>{totalComplaints}</p>
              </div>

              <div className="admin-report-card">
                <h3>Resolved Complaints</h3>
                <p>{resolvedComplaints}</p>
              </div>

              <div className="admin-report-card">
                <h3>Assigned Complaints</h3>
                <p>{assignedComplaints}</p>
              </div>

              <div className="admin-report-card">
                <h3>Unassigned Complaints</h3>
                <p>{unassignedComplaints}</p>
              </div>
            </div>
          </section>
        )}


        <section className="staff-panel">
          <h1>{activeMenu}</h1>
          <p>
            This section is ready for its feature integration.
          </p>
        </section>


      </main>
    </div>
  );

}

function App() {
  const [page, setPage] = useState(() => {
    const savedUser = localStorage.getItem("powerguardUser");
    return savedUser ? "consumerDashboard" : "home";
  });
  const [language, setLanguage] = useState("en");
  const t = translations[language];
  const [backendStatus, setBackendStatus] = useState("Checking...");
  const [loggedInUser, setLoggedInUser] = useState(() => {
    const savedUser = localStorage.getItem("powerguardUser");
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [returnToDashboard, setReturnToDashboard] = useState(false);
  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/health`)
      .then((response) => response.json())
      .then((data) => {
        setBackendStatus(data.status === "success" ? "Connected" : "Not Connected");
      })
      .catch(() => {
        setBackendStatus("Not Connected");
      });
  }, []);

  const features = [
    {
      icon: "⚡",
      title: language === "en"
        ? "AI Complaint Classification"
        : "AI शिकायत वर्गीकरण",
      desc: language === "en"
        ? "Automatically identifies and categorizes electricity complaints."
        : "बिजली की शिकायतों की स्वचालित पहचान और वर्गीकरण करता है।"
    },
    {
      icon: "🏢",
      title: language === "en"
        ? "Smart Office Routing"
        : "स्मार्ट कार्यालय रूटिंग",
      desc: language === "en"
        ? "Recommends the correct electricity office for every complaint."
        : "हर शिकायत के लिए सही बिजली कार्यालय का सुझाव देता है।"
    },
    {
      icon: "⏱",
      title: language === "en"
        ? "Resolution Time Prediction"
        : "समाधान समय का अनुमान",
      desc: language === "en"
        ? "Predicts the estimated time required to resolve complaints."
        : "शिकायतों के समाधान में लगने वाले समय का अनुमान लगाता है।"
    },
    {
      icon: "🔔",
      title: language === "en"
        ? "Deadline Risk Alerts"
        : "समय-सीमा जोखिम अलर्ट",
      desc: language === "en"
        ? "Identifies complaints that may exceed their resolution deadline."
        : "समय-सीमा पार करने वाली शिकायतों की पहचान करता है।"
    }
  ];

  return (
    <div className="app">


      {/* NAVBAR */}
      {page !== "consumerDashboard" &&
        loggedInUser?.role !== "admin" &&
        loggedInUser?.role !== "officer" && (
          <header className="navbar">
            <div className="logo">
              <span className="logo-icon">ϟ</span>
              POWERGUARD <b>AI</b>
            </div>

            <nav className="nav-links">
              <button onClick={() => setPage("home")}>{t.home}</button>
              <a href="#features">{t.features}</a>
              <a href="#about">{t.about}</a>
              <a href="#contact">{t.contact}</a>
            </nav>

            <div className="nav-actions">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
              </select>

              <button
                className="primary-btn"
                onClick={() => setPage("portals")}
              >
                {t.login}
              </button>
            </div>
          </header>
        )}


      {page === "home" ? (
        <>
          {/* HERO SECTION */}
          <section className="hero">
            <div className="hero-content">
              <p className={t.tagline}>
                SMART ELECTRICITY GRIEVANCE SYSTEM
              </p>

              <h1>
                {t.title} <span>AI</span>
              </h1>

              <h2>{t.slogan}</h2>

              <p className="hero-description">
                {t.description}
              </p>

              <div className="hero-buttons">
                <button
                  className="primary-btn"
                  onClick={() => setPage("complaint")}
                >
                  {t.getStarted}
                </button>

                <a className="outline-btn" href="#features">
                  {t.explore}
                </a>
              </div>
            </div>

            <div className="hero-symbol">
              <div className="shield">ϟ</div>
              <p>{t.heroVisual}</p>
            </div>
          </section>

          {/* FEATURES */}
          <section className="features-section" id="features">
            <p className="section-label">{t.featureLabel}</p>
            <h2>{t.featureTitle}</h2>
            <div className="section-line"></div>

            <div className="feature-grid">
              {features.map((feature, index) => (
                <div className="feature-card" key={index}>
                  <div className="feature-icon">{feature.icon}</div>
                  <h3>{feature.title}</h3>
                  <p>{feature.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ABOUT */}
          <section className="about-section" id="about">
            <div>
              <p className="section-label">{t.aboutLabel}</p>
              <h2>{t.aboutTitle}</h2>
              <p>{t.aboutDescription}</p>
            </div>

            <div className="about-icon">⚡</div>
          </section>

          {/* FOOTER */}
          <footer id="contact">
            <div className="logo">
              <span className="logo-icon">ϟ</span>
              POWERGUARD <b>AI</b>
            </div>
            <p>{t.footerDescription}</p>
            <p>{t.copyright}</p>
          </footer>
        </>
      ) : page === "portals" ? (
        <PortalSelection
          onSelect={(role) =>
            setPage(role === "guest" ? "complaint" : role + "Login")
          }
          onBack={() => {
            if (loggedInUser?.role === "consumer") {
              setPage("consumerDashboard");
            } else {
              setPage("home");
            }
          }}
        />
      ) : ["consumerLogin", "officerLogin", "adminLogin"].includes(page) ? (
        <PortalLogin
          role={page.replace("Login", "")}
          onBack={() => setPage("portals")}
          onLoginSuccess={(user) => {
            setLoggedInUser(user);
            setPage(user.role + "Dashboard");
          }}
        />
      ) : page === "officerDashboard" && loggedInUser ? (
        <OfficerDashboard
          user={loggedInUser}
          onLogout={() => {
            localStorage.removeItem("powerguardUser");
            localStorage.removeItem("token");
            setLoggedInUser(null);
            setPage("home");
          }}

        />) : page === "adminDashboard" && loggedInUser?.role === "admin" ? (
          <AdminDashboard
            user={loggedInUser}
            onLogout={() => {
              localStorage.removeItem("powerguardUser");
              localStorage.removeItem("token");
              setLoggedInUser(null);
              setPage("home");
            }}
          />
        ) : page === "consumerDashboard" && loggedInUser ? (
          <ConsumerDashboard
            user={loggedInUser}
            language={language}
            setLanguage={setLanguage}
            onLogout={() => {
              localStorage.removeItem("powerguardToken");
              localStorage.removeItem("powerguardUser");
              setLoggedInUser(null);
              setPage("home");
            }}
            onNewComplaint={() => setPage("complaint")}
          />
        ) : page === "complaint" ? (
          <ComplaintForm
            language={language}
            onBack={() => {
              setPage(
                loggedInUser?.role === "consumer"
                  ? "consumerDashboard"
                  : "home"
              );
            }}
          />
        ) : (
        <section className="login-placeholder">
          <h1>{t.welcome}</h1>

          <p>{t.loginMessage}</p>

          <button
            className="primary-btn"
            onClick={() => {
              if (loggedInUser?.role === "consumer") {
                setPage("consumerDashboard");
              } else {
                setPage("home");
              }
            }}
          >
            {t.backHome}
          </button>
        </section>
      )}

    </div>
  );
}

export default App;
