import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, CheckCircle, Clock, CreditCard, Layers, Search, Shield, User } from 'react-feather';
import { Link } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { masterApi, studentApi } from '../../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

function getCourses(response) {
  const body = response?.data ?? {};
  const values = [body.data, body.content, body.items, body];
  return values.find(Array.isArray) || [];
}

function money(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : 'Fee not listed';
}

function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export default function StudentCourseCatalog() {
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [selectedBatchId, setSelectedBatchId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    const [coursesResult, enrollmentsResult] = await Promise.allSettled([
      masterApi.get('/course/get-list', { params: { offset: 0, limit: 100 } }),
      studentApi.get('/enrollment/my-courses'),
    ]);

    if (coursesResult.status === 'fulfilled') {
      const list = getCourses(coursesResult.value).filter((course) => course.status !== false);
      setCourses(list);
      setError('');
    } else {
      const requestError = coursesResult.reason;
      setError(requestError?.response?.status === 403
        ? 'Your institution has not enabled course catalogue access for student accounts. Please contact the administrator.'
        : requestError?.response?.data?.message || 'Unable to load the course catalogue. Please check your connection.');
    }

    if (enrollmentsResult.status === 'fulfilled') {
      const list = enrollmentsResult.value.data?.data;
      setEnrollments(Array.isArray(list) ? list : []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const enrollmentByCourseId = useMemo(() => {
    const map = new Map();
    enrollments.forEach((item) => {
      if (item.courseDbId && item.status !== 'DROPPED') {
        map.set(item.courseDbId, item);
      }
    });
    return map;
  }, [enrollments]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return courses.filter((course) => {
      const batchMatches = (course.batches || []).some((b) => [b.batchName, b.batchCode, b.instructorName, b.schedule]
        .some((v) => String(v || '').toLowerCase().includes(query)));
      return batchMatches || [
        course.courseName,
        course.courseId,
        course.courseDescription,
        course.duration,
        course.instructorName,
      ].some((value) => String(value || '').toLowerCase().includes(query));
    });
  }, [courses, search]);

  const openCourseModal = (course) => {
    setSelected(course);
    const batches = Array.isArray(course.batches) ? course.batches : [];
    const firstJoinable = batches.find((b) => b.joinable);
    setSelectedBatchId(firstJoinable ? String(firstJoinable.id) : '');
  };

  const handleEnroll = async (course) => {
    if (!course?.id) return;
    const batches = Array.isArray(course.batches) ? course.batches : [];
    const openBatches = batches.filter((b) => b.status === 'UPCOMING' || b.status === 'ONGOING');
    if (openBatches.length > 0 && !selectedBatchId) {
      toast.error('Please select an available batch to join.');
      return;
    }

    setEnrollingId(course.id);
    try {
      const response = await studentApi.post('/enrollment/self-enroll', {
        courseId: course.id,
        ...(selectedBatchId ? { batchId: Number(selectedBatchId) } : {}),
      });
      const created = response.data?.data;
      if (created) {
        setEnrollments((current) => [
          created,
          ...current.filter((item) => item.courseDbId !== created.courseDbId),
        ]);
        loadData();
      }
      toast.success(response.data?.message || `Enrolled in ${course.courseName}.`);
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Unable to enrol in this course.');
    } finally {
      setEnrollingId(null);
    }
  };

  const selectedEnrollment = selected ? enrollmentByCourseId.get(selected.id) : null;
  const selectedBatches = useMemo(
    () => (selected && Array.isArray(selected.batches) ? selected.batches : []),
    [selected],
  );
  const hasAnyBatches = selectedBatches.length > 0;
  const hasJoinableBatch = selectedBatches.some((b) => b.joinable);

  return (
    <div className="dashboard-page student-catalog-page">
      <ToastContainer position="top-right" autoClose={3000} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> LEARNIFY COURSE CATALOGUE</div>
          <h1>Explore courses</h1>
          <p>Discover programmes offered by your institution, compare batches and instructors, and enrol directly.</p>
        </div>
        <span className="catalogue-count"><BookOpen size={16} /> {loading ? 'Loading catalogue' : `${courses.length} programmes`}</span>
      </div>

      <div className="catalogue-hero">
        <div>
          <span>LEARN SOMETHING NEW</span>
          <h2>Build skills that move you forward.</h2>
          <p>Choose a course and pick the batch schedule and instructor that best fits you.</p>
        </div>
        <div className="catalogue-hero-art"><BookOpen size={54} strokeWidth={1.25} /></div>
      </div>

      <div className="catalogue-toolbar">
        <div><h2>Available programmes</h2><p>Choose a course to view its batches, instructors and details.</p></div>
        <label className="catalogue-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search courses, batches or instructors…" /></label>
      </div>

      {error && <div className="catalogue-alert"><Shield size={18} /><span>{error}</span></div>}

      {loading ? (
        <div className="student-course-grid catalogue-grid">{[1, 2, 3].map((item) => <div className="student-course-skeleton" key={item} />)}</div>
      ) : filtered.length ? (
        <div className="student-course-grid catalogue-grid">
          {filtered.map((course, index) => {
            const enrolled = enrollmentByCourseId.get(course.id);
            const batchInstructors = [...new Set((course.batches || []).map((b) => b.instructorName).filter(Boolean))];
            const facultyDisplay = batchInstructors.length
              ? batchInstructors.join(', ')
              : course.instructorName;
            return (
              <article className="student-course-card" key={course.id || course.courseId || index}>
                <div className={`student-course-art course-art-${index % 3}`}>
                  <span>{course.courseId || 'LEARNIFY PROGRAMME'}</span>
                  <BookOpen size={36} strokeWidth={1.4} />
                </div>
                <div className="student-course-card-body">
                  <div className="student-course-meta">
                    <span><Clock size={13} /> {course.courseDuration || course.duration || 'Duration not listed'}</span>
                    <strong><CreditCard size={13} /> {money(course.courseFee ?? course.fee)}</strong>
                  </div>
                  <h3>{course.courseName || 'Untitled course'}</h3>
                  <p>{course.courseDescription || course.description || 'Course details will be provided by your institution.'}</p>
                  <div className="learning-card-meta">
                    {course.batchCount > 0 && (
                      <span><Layers size={12} /> {course.openBatchCount ?? 0} open batch{(course.openBatchCount ?? 0) === 1 ? '' : 'es'}</span>
                    )}
                    {facultyDisplay && <span><User size={12} /> {facultyDisplay}</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginTop: 'auto' }}>
                    <button className="student-course-link" type="button" onClick={() => openCourseModal(course)}>
                      {course.batchCount > 0 ? 'Choose batch & enrol' : 'View details'} <ArrowRight size={15} />
                    </button>
                    {enrolled && (
                      <span className="student-enrolled-pill">
                        <CheckCircle size={11} /> {enrolled.status === 'COMPLETED' ? 'Completed' : 'Enrolled'}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="student-empty-state catalog-empty">
          <span className="student-empty-icon"><BookOpen size={22} /></span>
          <strong>{search ? 'No matching courses' : 'No published courses yet'}</strong>
          <p>{search ? 'Try another course name, batch or instructor keyword.' : 'Your institution has not published any active programmes to the catalogue yet.'}</p>
        </div>
      )}

      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section className="enterprise-modal student-course-modal" role="dialog" aria-modal="true" aria-labelledby="student-course-title">
            <div className="modal-heading">
              <div><span className="card-kicker">COURSE DETAILS</span><h2 id="student-course-title">{selected.courseName || 'Course information'}</h2></div>
              <button className="icon-button" type="button" onClick={() => setSelected(null)} aria-label="Close course details">×</button>
            </div>
            <div className="student-course-detail-grid">
              <div><span>Course ID</span><strong>{selected.courseId || '—'}</strong></div>
              <div><span>Duration</span><strong>{selected.courseDuration || selected.duration || 'Not specified'}</strong></div>
              <div><span>Published fee</span><strong>{money(selected.courseFee ?? selected.fee)}</strong></div>
              {selected.instructorName && <div><span>Default instructor</span><strong>{selected.instructorName}</strong></div>}
            </div>
            <p className="student-course-description">{selected.courseDescription || selected.description || 'No additional description has been provided.'}</p>

            {selectedEnrollment ? (
              <div className="enrollment-notice">
                <CheckCircle size={18} />
                <span>
                  You are enrolled in this course ({selectedEnrollment.enrollmentCode}
                  {selectedEnrollment.batchName ? ` · Batch: ${selectedEnrollment.batchName}` : ''}
                  {selectedEnrollment.instructorName ? ` · Instructor: ${selectedEnrollment.instructorName}` : ''})
                  · Progress: {selectedEnrollment.progressPercent ?? 0}%.
                </span>
              </div>
            ) : hasAnyBatches ? (
              <div className="batch-selector-wrap">
                <label>Select a batch to join</label>
                <div className="batch-option-list">
                  {selectedBatches.map((batch) => {
                    const isSelected = String(batch.id) === String(selectedBatchId);
                    const seatsText = batch.maxCapacity
                      ? `${Math.max(0, batch.maxCapacity - (batch.enrolledCount || 0))} seats left`
                      : `${batch.enrolledCount ?? 0} enrolled`;
                    return (
                      <button
                        key={batch.id}
                        type="button"
                        disabled={!batch.joinable}
                        className={`batch-option-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => setSelectedBatchId(String(batch.id))}
                      >
                        <div className="batch-option-main">
                          <strong>{batch.batchName} <span className="id-chip">{batch.batchCode}</span></strong>
                          <small>
                            <User size={11} style={{ display: 'inline', marginRight: '4px' }} />
                            Instructor: {batch.instructorName || selected.instructorName || 'To be assigned'}
                            {batch.instructorSpecialization ? ` (${batch.instructorSpecialization})` : ''}
                          </small>
                          <small>
                            <Clock size={11} style={{ display: 'inline', marginRight: '4px' }} />
                            {batch.schedule || 'Schedule to be announced'}
                            {batch.startDate ? ` · Starts ${formatDate(batch.startDate)}` : ''}
                          </small>
                        </div>
                        <div className="batch-option-meta">
                          <span className={`status-pill ${batch.joinable ? 'active' : 'dropped'}`}>
                            <i />{batch.joinable ? batch.status : (batch.maxCapacity && batch.enrolledCount >= batch.maxCapacity ? 'FULL' : batch.status)}
                          </span>
                          <small style={{ color: '#83746b', fontSize: '12px' }}>{seatsText}</small>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {!hasJoinableBatch && (
                  <div className="enrollment-notice" style={{ marginTop: '10px' }}>
                    <Calendar size={18} />
                    <span>All configured batches for this course are currently full or closed. Contact your administrator for upcoming batches.</span>
                  </div>
                )}
              </div>
            ) : null}

            <div className="form-actions student-course-modal-actions">
              <button className="button-secondary" type="button" onClick={() => setSelected(null)}>Close details</button>
              {selectedEnrollment ? (
                <Link className="button-primary" to="/my-learning">Open My learning <ArrowRight size={15} /></Link>
              ) : (
                <button
                  className="button-primary"
                  type="button"
                  disabled={enrollingId === selected.id || (hasAnyBatches && (!hasJoinableBatch || !selectedBatchId))}
                  onClick={() => handleEnroll(selected)}
                >
                  {enrollingId === selected.id
                    ? 'Enrolling…'
                    : (hasAnyBatches ? 'Enrol in selected batch' : 'Enrol in course')}
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
