import { ArrowUpRight, Users, UserPlus, Calendar, Shield } from 'react-feather';

export default function Instructors() {
  return (
    <div className="dashboard-page">
      <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> PEOPLE MANAGEMENT</div><h1>Instructors</h1><p>Manage faculty profiles, teaching assignments and instructor access.</p></div><span className="module-preview-badge">MODULE SETUP</span></div>
      <section className="surface-card module-intro-card">
        <div className="module-intro-icon"><Users size={24} /></div>
        <div className="module-intro-copy"><span className="card-kicker">FACULTY DIRECTORY</span><h2>Your instructor workspace starts here.</h2><p>The current project contains an instructor screen placeholder, but no instructor list or CRUD API endpoint was included in the supplied frontend. This page is prepared as the module entry point without displaying fabricated faculty records.</p></div>
      </section>
      <div className="module-feature-grid">
        <article className="surface-card module-feature"><span className="module-feature-icon blue"><UserPlus size={19} /></span><h3>Instructor profiles</h3><p>Personal details, contact information, qualifications and employment status.</p><span className="planned-label">API integration required</span></article>
        <article className="surface-card module-feature"><span className="module-feature-icon violet"><Calendar size={19} /></span><h3>Teaching assignments</h3><p>Link instructors to courses, batches, academic terms and schedules.</p><span className="planned-label">API integration required</span></article>
        <article className="surface-card module-feature"><span className="module-feature-icon green"><Shield size={19} /></span><h3>Access & permissions</h3><p>Prepare role-based access for faculty and academic administrators.</p><span className="planned-label">Backend policy required</span></article>
      </div>
      <div className="module-integration-note"><ArrowUpRight size={16} /><span>Next backend contract: define instructor list, create, update, deactivate and detail endpoints in Spring Boot.</span></div>
    </div>
  );
}
