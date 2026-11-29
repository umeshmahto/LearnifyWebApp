import { Award, ArrowRight, Download, FileText, Shield } from 'react-feather';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';

export default function Certification() {
  const { role } = useAuth();
  const isStudent = role !== 'ROLE_ADMIN';

  if (isStudent) {
    return (
      <div className="dashboard-page student-module-page">
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> LEARNING ACHIEVEMENTS</div><h1>My certificates</h1><p>View and download credentials earned through completed courses.</p></div></div>
        <section className="surface-card student-module-hero"><span className="student-module-icon amber"><Award size={24} /></span><div><span className="card-kicker">YOUR ACHIEVEMENTS</span><h2>Every completed course deserves recognition.</h2><p>Certificates issued by your institution will be listed here with their course name, issue date and verification reference.</p></div></section>
        <section className="student-empty-state student-module-empty"><span className="student-empty-icon"><Award size={23} /></span><strong>No certificates issued yet</strong><p>When you complete an eligible course and your institution issues a certificate, it will become available here. Certificate records and PDF download APIs are not connected yet.</p><Link to="/courses" className="student-outline-button">Explore courses <ArrowRight size={15} /></Link></section>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> LEARNING CREDENTIALS</div><h1>Certifications</h1><p>Manage course completion credentials and certificate verification.</p></div><span className="module-preview-badge">MODULE SETUP</span></div>
      <section className="surface-card module-intro-card">
        <div className="module-intro-icon certificate"><Award size={24} /></div>
        <div className="module-intro-copy"><span className="card-kicker">CERTIFICATE MANAGEMENT</span><h2>Credentials that represent learner achievement.</h2><p>The current project does not yet include certificate issuance or retrieval endpoints. The workspace is prepared for the certificate lifecycle without displaying fabricated records.</p></div>
      </section>
      <div className="module-feature-grid">
        <article className="surface-card module-feature"><span className="module-feature-icon blue"><FileText size={19} /></span><h3>Issue certificates</h3><p>Generate certificates after course, exam or programme completion.</p><span className="planned-label">API integration required</span></article>
        <article className="surface-card module-feature"><span className="module-feature-icon violet"><Download size={19} /></span><h3>Download & share</h3><p>Provide downloadable PDF credentials with unique certificate numbers.</p><span className="planned-label">PDF service required</span></article>
        <article className="surface-card module-feature"><span className="module-feature-icon green"><Shield size={19} /></span><h3>Verify credentials</h3><p>Support public verification using a unique ID or QR code.</p><span className="planned-label">Verification API required</span></article>
      </div>
      <div className="module-integration-note"><ArrowRight size={16} /><span>Next backend contract: certificate templates, issuance records, PDF generation and public verification endpoints.</span></div>
    </div>
  );
}
