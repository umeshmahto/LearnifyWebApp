import { ArrowRight, BookOpen, Clock, PlayCircle } from 'react-feather';
import { Link } from 'react-router-dom';

export default function StudentMyLearning() {
  return (
    <div className="dashboard-page student-module-page">
      <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> YOUR ACADEMIC JOURNEY</div><h1>My learning</h1><p>All your enrolled courses, lesson progress and learning activity in one place.</p></div><Link className="button-primary" to="/courses"><BookOpen size={16} /> Explore courses</Link></div>
      <section className="surface-card student-module-hero"><span className="student-module-icon teal"><PlayCircle size={24} /></span><div><span className="card-kicker">YOUR COURSE SPACE</span><h2>Your learning journey starts with an enrolment.</h2><p>Once your institution enrols you in a course, your lessons, completion progress and recently viewed content will be listed here.</p></div></section>
      <section className="student-empty-state student-module-empty"><span className="student-empty-icon"><Clock size={23} /></span><strong>Course enrolment is not connected yet</strong><p>The current backend provides the course catalogue but does not yet expose student enrolment or purchased-course APIs. No course progress is being fabricated here.</p><Link to="/courses" className="student-outline-button">Browse available courses <ArrowRight size={15} /></Link></section>
    </div>
  );
}
