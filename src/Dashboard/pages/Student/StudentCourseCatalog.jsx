import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Clock, CreditCard, Search, Shield } from 'react-feather';
import { masterApi } from '../../../services/apiClient';

function getCourses(response) {
  const body = response?.data ?? {};
  const values = [body.data, body.content, body.items, body];
  return values.find(Array.isArray) || [];
}

function money(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : 'Fee not listed';
}

export default function StudentCourseCatalog() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    masterApi.get('/course/get-list', { params: { offset: 0, limit: 100 } })
      .then((response) => { if (active) { setCourses(getCourses(response)); setError(''); } })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.response?.status === 403
          ? 'Your institution has not enabled course catalogue access for student accounts. Please contact the administrator.'
          : requestError.response?.data?.message || 'Unable to load the course catalogue. Please check your connection.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return courses.filter((course) => [course.courseName, course.courseId, course.courseDescription, course.courseDuration]
      .some((value) => String(value || '').toLowerCase().includes(query)));
  }, [courses, search]);

  return (
    <div className="dashboard-page student-catalog-page">
      <div className="page-heading">
        <div><div className="eyebrow"><span className="eyebrow-dot" /> LEARNIFY COURSE CATALOGUE</div><h1>Explore courses</h1><p>Discover programmes offered by your institution and find your next learning opportunity.</p></div>
        <span className="catalogue-count"><BookOpen size={16} /> {loading ? 'Loading catalogue' : `${courses.length} programmes`}</span>
      </div>
      <div className="catalogue-hero">
        <div><span>LEARN SOMETHING NEW</span><h2>Build skills that move you forward.</h2><p>Explore course details, duration and published fees. Your institution manages enrolment and payment access.</p></div>
        <div className="catalogue-hero-art"><BookOpen size={54} strokeWidth={1.25} /></div>
      </div>
      <div className="catalogue-toolbar"><div><h2>Available programmes</h2><p>Choose a course to review its details.</p></div><label className="catalogue-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search courses…" /></label></div>
      {error && <div className="catalogue-alert"><Shield size={18} /><span>{error}</span></div>}
      {loading ? <div className="student-course-grid catalogue-grid">{[1, 2, 3].map((item) => <div className="student-course-skeleton" key={item} />)}</div> : filtered.length ? (
        <div className="student-course-grid catalogue-grid">
          {filtered.map((course, index) => <article className="student-course-card" key={course.id || course.courseId || index}>
            <div className={`student-course-art course-art-${index % 3}`}><span>{course.courseId || 'LEARNIFY PROGRAMME'}</span><BookOpen size={36} strokeWidth={1.4} /></div>
            <div className="student-course-card-body">
              <div className="student-course-meta"><span><Clock size={13} /> {course.courseDuration || course.duration || 'Duration not listed'}</span><strong><CreditCard size={13} /> {money(course.courseFee ?? course.fee)}</strong></div>
              <h3>{course.courseName || 'Untitled course'}</h3>
              <p>{course.courseDescription || course.description || 'Course details will be provided by your institution.'}</p>
              <button className="student-course-link" type="button" onClick={() => setSelected(course)}>View details <ArrowRight size={15} /></button>
            </div>
          </article>)}
        </div>
      ) : <div className="student-empty-state catalog-empty"><span className="student-empty-icon"><BookOpen size={22} /></span><strong>{search ? 'No matching courses' : 'No published courses yet'}</strong><p>{search ? 'Try another course name or keyword.' : 'Your institution has not published any programmes to the catalogue yet.'}</p></div>}

      {selected && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section className="enterprise-modal student-course-modal" role="dialog" aria-modal="true" aria-labelledby="student-course-title"><div className="modal-heading"><div><span className="card-kicker">COURSE DETAILS</span><h2 id="student-course-title">{selected.courseName || 'Course information'}</h2></div><button className="icon-button" type="button" onClick={() => setSelected(null)} aria-label="Close course details">×</button></div><div className="student-course-detail-grid"><div><span>Course ID</span><strong>{selected.courseId || '—'}</strong></div><div><span>Duration</span><strong>{selected.courseDuration || selected.duration || 'Not specified'}</strong></div><div><span>Published fee</span><strong>{money(selected.courseFee ?? selected.fee)}</strong></div></div><p className="student-course-description">{selected.courseDescription || selected.description || 'No additional description has been provided.'}</p><div className="enrollment-notice"><Shield size={18} /><span>Course purchase and enrolment are not connected to the current backend yet. Please contact your institution administrator to request access.</span></div><div className="form-actions student-course-modal-actions"><button className="button-secondary" type="button" disabled title="Payment and enrolment APIs are not connected yet">Purchase / enrol · unavailable</button><button className="button-primary" type="button" onClick={() => setSelected(null)}>Close details</button></div></section></div>}
    </div>
  );
}
