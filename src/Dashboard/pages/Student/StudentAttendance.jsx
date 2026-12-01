import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle,
  Clipboard,
  Clock,
} from 'react-feather';
import { Link } from 'react-router-dom';
import { studentApi } from '../../../services/apiClient';

function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export default function StudentAttendance() {
  const [summary, setSummary] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await studentApi.get('/attendance/my-attendance', {
        params: selectedCourseId ? { courseId: Number(selectedCourseId) } : {},
      });
      setSummary(response.data?.data || null);
    } catch (requestError) {
      setSummary(null);
      setError(requestError.response?.data?.message || 'Unable to load your attendance records.');
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const totalSessions = summary?.totalSessions ?? 0;
  const attendedCount = (summary?.presentCount ?? 0) + (summary?.lateCount ?? 0);
  const missedCount = (summary?.absentCount ?? 0) + (summary?.excusedCount ?? 0);
  const percentage = summary?.attendancePercentage ?? 0;
  const courseBreakdown = Array.isArray(summary?.courseBreakdown) ? summary.courseBreakdown : [];
  const records = Array.isArray(summary?.records) ? summary.records : [];

  return (
    <div className="dashboard-page student-module-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> ACADEMIC RECORDS</div>
          <h1>Attendance</h1>
          <p>Review your class attendance rate, course breakdown and session history.</p>
        </div>
        <Link className="button-secondary" to="/my-learning"><ArrowRight size={15} /> My learning</Link>
      </div>

      <div className="student-summary-grid">
        <div className="student-summary-card">
          <span className="student-summary-icon green"><CheckCircle size={18} /></span>
          <div>
            <small>Attendance rate</small>
            <strong>{loading ? '—' : totalSessions ? `${percentage}%` : 'No sessions'}</strong>
          </div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon blue"><Calendar size={18} /></span>
          <div>
            <small>Present / Late sessions</small>
            <strong>{loading ? '—' : `${attendedCount} of ${totalSessions}`}</strong>
          </div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon amber"><Clipboard size={18} /></span>
          <div>
            <small>Absent / Excused</small>
            <strong>{loading ? '—' : missedCount}</strong>
          </div>
        </div>
      </div>

      {error && (
        <div className="inline-error">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button type="button" onClick={fetchAttendance}>Retry</button>
        </div>
      )}

      {!loading && courseBreakdown.length > 0 && (
        <section className="attendance-course-grid" aria-label="Course attendance breakdown">
          {courseBreakdown.map((course) => (
            <article className="attendance-course-card" key={course.courseDbId}>
              <div className="overview-activity-row-top">
                <div>
                  <span className="id-chip">{course.courseCode}</span>
                  <h3 style={{ margin: '6px 0 0', fontSize: '13px', color: '#26334a' }}>{course.courseName}</h3>
                </div>
                <strong style={{ fontSize: '15px', color: '#277c76' }}>{course.attendancePercentage}%</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${course.attendancePercentage}%` }} />
              </div>
              <div className="learning-card-meta">
                <span>Present: {course.presentCount}</span>
                <span>Late: {course.lateCount}</span>
                <span>Absent: {course.absentCount}</span>
                <span>Excused: {course.excusedCount}</span>
              </div>
            </article>
          ))}
        </section>
      )}

      <section className="surface-card data-table-card">
        <div className="table-toolbar">
          <div>
            <h2>Session history</h2>
            <p>Date-wise attendance recorded by your institution.</p>
          </div>
          {courseBreakdown.length > 0 && (
            <select
              className="table-filter-select"
              aria-label="Filter attendance by course"
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
            >
              <option value="">All courses</option>
              {courseBreakdown.map((course) => (
                <option key={course.courseDbId} value={course.courseDbId}>{course.courseName}</option>
              ))}
            </select>
          )}
        </div>

        <div className="table-scroll-wrap">
          <table className="enterprise-table">
            <thead>
              <tr>
                <th>DATE</th>
                <th>COURSE</th>
                <th>STATUS</th>
                <th>REMARKS</th>
                <th>RECORDED BY</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5"><div className="table-state"><span className="loading-spinner" /> Loading attendance records…</div></td></tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="5">
                    <div className="table-state">
                      <Clock size={22} />
                      <strong>No attendance sessions recorded yet</strong>
                      <span>When your instructor or administrator marks attendance for your enrolled courses, it will appear here.</span>
                    </div>
                  </td>
                </tr>
              ) : records.map((record) => (
                <tr key={record.id}>
                  <td>{formatDate(record.attendanceDate)}</td>
                  <td>
                    <div className="table-primary-cell">
                      <span>
                        <strong>{record.courseName}</strong>
                        <small>{record.courseCode}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={`status-pill ${String(record.status || '').toLowerCase()}`}>
                      <i />{record.status}
                    </span>
                  </td>
                  <td>{record.remarks || '—'}</td>
                  <td>{record.markedBy || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
