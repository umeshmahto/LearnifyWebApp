import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  Layers,
  PlayCircle,
  User,
} from 'react-feather';
import { Link } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { studentApi } from '../../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function statusPillClass(status) {
  if (status === 'COMPLETED') return 'completed';
  if (status === 'DROPPED') return 'dropped';
  return 'active';
}

function statusText(status) {
  if (status === 'COMPLETED') return 'Completed';
  if (status === 'DROPPED') return 'Dropped';
  return 'In progress';
}

export default function StudentMyLearning() {
  const [enrollments, setEnrollments] = useState([]);
  const [filter, setFilter] = useState('ENROLLED');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');

  const fetchMyCourses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await studentApi.get('/enrollment/my-courses');
      const payload = response.data?.data;
      setEnrollments(Array.isArray(payload) ? payload : []);
    } catch (requestError) {
      setEnrollments([]);
      setError(requestError.response?.data?.message || 'Unable to load your enrolled courses.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyCourses();
  }, [fetchMyCourses]);

  const activeEnrollments = useMemo(
    () => enrollments.filter((item) => item.status === 'ACTIVE'),
    [enrollments],
  );
  const completedEnrollments = useMemo(
    () => enrollments.filter((item) => item.status === 'COMPLETED'),
    [enrollments],
  );

  const visibleEnrollments = useMemo(() => {
    if (filter === 'ACTIVE') return activeEnrollments;
    if (filter === 'COMPLETED') return completedEnrollments;
    if (filter === 'DROPPED') return enrollments.filter((item) => item.status === 'DROPPED');
    return enrollments.filter((item) => item.status !== 'DROPPED');
  }, [enrollments, activeEnrollments, completedEnrollments, filter]);

  const handleProgressUpdate = async (enrollment, nextProgress) => {
    const clamped = Math.max(0, Math.min(100, Number(nextProgress)));
    setUpdatingId(enrollment.id);
    try {
      const response = await studentApi.patch(`/enrollment/my-courses/${enrollment.id}/progress`, null, {
        params: { progressPercent: clamped },
      });
      const updated = response.data?.data;
      if (updated) {
        setEnrollments((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      }
      toast.success(clamped === 100 ? 'Course marked as completed!' : `Progress updated to ${clamped}%.`);
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Could not update learning progress.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDropCourse = async (enrollment) => {
    if (!window.confirm(`Drop "${enrollment.courseName}" from your active learning?`)) return;
    setUpdatingId(enrollment.id);
    try {
      const response = await studentApi.delete(`/enrollment/my-courses/${enrollment.id}`);
      const updated = response.data?.data;
      if (updated) {
        setEnrollments((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      }
      toast.success(response.data?.message || 'Course dropped.');
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Unable to drop this course.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="dashboard-page student-module-page">
      <ToastContainer position="top-right" autoClose={2800} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR ACADEMIC JOURNEY</div>
          <h1>My learning</h1>
          <p>All your enrolled courses, lesson progress and completion status in one place.</p>
        </div>
        <Link className="button-primary" to="/courses"><BookOpen size={16} /> Explore courses</Link>
      </div>

      <div className="student-summary-grid">
        <div className="student-summary-card">
          <span className="student-summary-icon blue"><Layers size={18} /></span>
          <div><small>Total enrolled</small><strong>{loading ? '—' : activeEnrollments.length + completedEnrollments.length}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon amber"><PlayCircle size={18} /></span>
          <div><small>In progress</small><strong>{loading ? '—' : activeEnrollments.length}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon green"><CheckCircle size={18} /></span>
          <div><small>Completed</small><strong>{loading ? '—' : completedEnrollments.length}</strong></div>
        </div>
      </div>

      <div className="my-learning-filters">
        <div className="filter-tab-group" role="tablist" aria-label="Filter enrolled courses">
          <button type="button" className={filter === 'ENROLLED' ? 'active' : ''} onClick={() => setFilter('ENROLLED')}>All enrolled</button>
          <button type="button" className={filter === 'ACTIVE' ? 'active' : ''} onClick={() => setFilter('ACTIVE')}>In progress</button>
          <button type="button" className={filter === 'COMPLETED' ? 'active' : ''} onClick={() => setFilter('COMPLETED')}>Completed</button>
          <button type="button" className={filter === 'DROPPED' ? 'active' : ''} onClick={() => setFilter('DROPPED')}>Dropped</button>
        </div>
      </div>

      {error && (
        <div className="inline-error">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button type="button" onClick={fetchMyCourses}>Retry</button>
        </div>
      )}

      {loading ? (
        <div className="student-course-grid">{[1, 2, 3].map((item) => <div className="student-course-skeleton" key={item} />)}</div>
      ) : visibleEnrollments.length === 0 ? (
        <section className="student-empty-state student-module-empty">
          <span className="student-empty-icon"><Clock size={23} /></span>
          <strong>{enrollments.length === 0 ? 'You have not enrolled in any courses yet' : 'No courses in this view'}</strong>
          <p>{enrollments.length === 0 ? 'Browse the institution course catalogue and enrol in a programme to start tracking your progress.' : 'Switch filter tabs or explore more courses in the catalogue.'}</p>
          <Link to="/courses" className="student-outline-button">Browse available courses <ArrowRight size={15} /></Link>
        </section>
      ) : (
        <div className="learning-card-grid">
          {visibleEnrollments.map((item) => {
            const busy = updatingId === item.id;
            const progress = item.progressPercent ?? 0;
            return (
              <article className="learning-card" key={item.id || item.enrollmentCode}>
                <div className="learning-card-top">
                  <div>
                    <span className="id-chip">{item.courseCode} · {item.enrollmentCode}</span>
                    <h3>{item.courseName}</h3>
                  </div>
                  <span className={`status-pill ${statusPillClass(item.status)}`}>
                    <i />{statusText(item.status)}
                  </span>
                </div>

                <div className="learning-card-meta">
                  <span><Clock size={13} /> {item.courseDuration || 'Self-paced'}</span>
                  {item.instructorName && <span><User size={13} /> {item.instructorName}</span>}
                  {item.batchName && <span><Layers size={13} /> {item.batchName}{item.batchSchedule ? ` · ${item.batchSchedule}` : ''}</span>}
                  <span><Calendar size={13} /> Enrolled {formatDate(item.enrolledAt)}</span>
                </div>

                {item.courseDescription && (
                  <p style={{ margin: 0, color: '#83746b', fontSize: '12px', lineHeight: 1.55 }}>
                    {item.courseDescription}
                  </p>
                )}

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '12px', color: '#66574f', fontWeight: 700 }}>
                    <span>Course progress</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="progress-track">
                    <div className={`progress-fill ${item.status === 'COMPLETED' ? 'completed' : ''}`} style={{ width: `${progress}%` }} />
                  </div>
                </div>

                {item.status !== 'DROPPED' && (
                  <div className="learning-card-actions">
                    {progress < 100 && (
                      <>
                        <button
                          type="button"
                          className="learning-action-btn"
                          disabled={busy}
                          onClick={() => handleProgressUpdate(item, Math.min(100, progress + 25))}
                        >
                          +25% progress
                        </button>
                        <button
                          type="button"
                          className="learning-action-btn primary"
                          disabled={busy}
                          onClick={() => handleProgressUpdate(item, 100)}
                        >
                          Mark complete
                        </button>
                      </>
                    )}
                    {item.status === 'ACTIVE' && (
                      <button
                        type="button"
                        className="learning-action-btn danger"
                        disabled={busy}
                        onClick={() => handleDropCourse(item)}
                      >
                        Drop course
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
