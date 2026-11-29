import { ArrowRight, Calendar, Clipboard, Clock } from 'react-feather';
import { Link } from 'react-router-dom';

export default function StudentAttendance() {
  return (
    <div className="dashboard-page student-module-page">
      <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> ACADEMIC RECORDS</div><h1>Attendance</h1><p>Review your class attendance, monthly summary and session history.</p></div></div>
      <section className="attendance-intro-grid">
        <article className="surface-card attendance-info-card"><span className="student-stat-icon amber"><Calendar size={19} /></span><h2>Attendance overview</h2><p>Your present days, absences and attendance percentage will appear here when the institution attendance service is connected.</p></article>
        <article className="surface-card attendance-info-card"><span className="student-stat-icon blue"><Clipboard size={19} /></span><h2>Session history</h2><p>Class-wise attendance and date-specific records will be available in this section.</p></article>
      </section>
      <section className="student-empty-state student-module-empty"><span className="student-empty-icon"><Clock size={23} /></span><strong>Attendance records are not available yet</strong><p>The supplied backend does not currently expose student attendance endpoints. This page is ready for real attendance data when that module is added.</p><Link to="/my-learning" className="student-outline-button">Back to my learning <ArrowRight size={15} /></Link></section>
    </div>
  );
}
