import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Clock,
  Layers,
  RefreshCw,
  User,
} from 'react-feather';
import { Link } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { studentApi } from '../../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function todayIso() {
  return toIsoDate(new Date());
}

function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function getApiMessage(error, fallback) {
  const data = error.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0];
    if (first) return first;
  }
  return data?.message || fallback;
}

export default function StudentAttendance() {
  const [summary, setSummary] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [checkinEnrollmentId, setCheckinEnrollmentId] = useState('');
  const [checkinRemarks, setCheckinRemarks] = useState('');
  const [submittingCheckin, setSubmittingCheckin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await studentApi.get('/attendance/my-attendance', {
        params: selectedCourseId ? { courseId: Number(selectedCourseId) } : {},
      });
      const data = response.data?.data || null;
      setSummary(data);
      const options = Array.isArray(data?.eligibleEnrollments) ? data.eligibleEnrollments : [];
      setCheckinEnrollmentId((current) => {
        if (current && options.some((opt) => String(opt.enrollmentId) === String(current))) {
          return current;
        }
        return options[0] ? String(options[0].enrollmentId) : '';
      });
    } catch (requestError) {
      setSummary(null);
      setError(getApiMessage(requestError, 'Unable to load your attendance records.'));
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
  const eligibleEnrollments = useMemo(
    () => (Array.isArray(summary?.eligibleEnrollments) ? summary.eligibleEnrollments : []),
    [summary],
  );
  const courseBreakdown = Array.isArray(summary?.courseBreakdown) ? summary.courseBreakdown : [];
  const records = useMemo(
    () => (Array.isArray(summary?.records) ? summary.records : []),
    [summary],
  );

  const recordsByDate = useMemo(() => {
    const map = new Map();
    records.forEach((record) => {
      if (!record.attendanceDate) return;
      const list = map.get(record.attendanceDate) || [];
      list.push(record);
      map.set(record.attendanceDate, list);
    });
    return map;
  }, [records]);

  const calendarCells = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const leadingEmpty = (firstDay.getDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < leadingEmpty; i += 1) {
      cells.push({ empty: true, key: `empty-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = toIsoDate(new Date(year, month, day));
      cells.push({ empty: false, day, iso, key: iso });
    }
    return cells;
  }, [calendarMonth]);

  const today = todayIso();
  const isSelectedDateToday = selectedDate === today;
  const selectedDayRecords = recordsByDate.get(selectedDate) || [];
  const activeCheckinOption = eligibleEnrollments.find(
    (opt) => String(opt.enrollmentId) === String(checkinEnrollmentId),
  );
  const todayRecordForSelectedOption = useMemo(() => {
    if (!activeCheckinOption) return null;
    return (recordsByDate.get(today) || []).find(
      (rec) => Number(rec.courseDbId) === Number(activeCheckinOption.courseDbId),
    ) || null;
  }, [activeCheckinOption, recordsByDate, today]);

  const handleSelfMarkPresent = async (event) => {
    event.preventDefault();
    if (!activeCheckinOption) {
      toast.error('Please select an enrolled course and batch.');
      return;
    }

    setSubmittingCheckin(true);
    try {
      const response = await studentApi.post('/attendance/self-mark', {
        courseId: activeCheckinOption.courseDbId,
        ...(activeCheckinOption.batchId ? { batchId: activeCheckinOption.batchId } : {}),
        attendanceDate: today,
        remarks: checkinRemarks.trim() || null,
      });
      setCheckinRemarks('');
      toast.success(response.data?.message || 'Marked present for today.');
      await fetchAttendance();
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Could not mark your attendance.'));
    } finally {
      setSubmittingCheckin(false);
    }
  };

  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(calendarMonth);

  return (
    <div className="dashboard-page student-module-page">
      <ToastContainer position="top-right" autoClose={2800} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> ACADEMIC RECORDS</div>
          <h1>Attendance</h1>
          <p>Mark yourself present for your enrolled batch on today&apos;s calendar and track your attendance rate.</p>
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

      <section className="attendance-calendar-layout" aria-label="Attendance calendar and self check-in">
        <article className="surface-card attendance-calendar-card">
          <div className="calendar-header">
            <div>
              <span className="card-kicker">ATTENDANCE CALENDAR</span>
              <h2>{monthLabel}</h2>
            </div>
            <div className="calendar-nav">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDate(today);
                }}
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div className="calendar-weekdays">
            {WEEKDAYS.map((day) => <div key={day}>{day}</div>)}
          </div>

          <div className="calendar-days-grid">
            {calendarCells.map((cell) => {
              if (cell.empty) {
                return <div key={cell.key} className="calendar-day-cell empty" aria-hidden="true" />;
              }
              const dayRecords = recordsByDate.get(cell.iso) || [];
              const isToday = cell.iso === today;
              const isSelected = cell.iso === selectedDate;
              const isFuture = cell.iso > today;
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`calendar-day-cell ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${isFuture ? 'future' : ''}`}
                >
                  <span className="calendar-day-num">{cell.day}</span>
                  {dayRecords.length > 0 && (
                    <span className="calendar-dots">
                      {dayRecords.slice(0, 4).map((rec) => (
                        <span
                          key={rec.id}
                          className={`calendar-dot ${String(rec.status || '').toLowerCase()}`}
                          title={`${rec.courseName}: ${rec.status}`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="calendar-legend">
            <span><i className="calendar-dot present" /> Present</span>
            <span><i className="calendar-dot late" /> Late</span>
            <span><i className="calendar-dot absent" /> Absent</span>
            <span><i className="calendar-dot excused" /> Excused</span>
          </div>
        </article>

        <aside className="surface-card attendance-checkin-card">
          <div className="modal-heading" style={{ marginBottom: '14px' }}>
            <div>
              <span className="card-kicker">{isSelectedDateToday ? 'SELF CHECK-IN · TODAY' : 'SELECTED DAY'}</span>
              <h2>{formatDate(selectedDate)}</h2>
            </div>
            {isSelectedDateToday && <span className="status-pill present"><i />Today</span>}
          </div>

          {isSelectedDateToday ? (
            eligibleEnrollments.length === 0 ? (
              <div className="student-no-activity" style={{ padding: '14px 0' }}>
                <span><Layers size={20} /></span>
                <div>
                  <strong>No active batch enrolments</strong>
                  <p>Enrol in a course and batch first to mark your daily attendance.</p>
                  <Link to="/courses">Explore courses <ArrowRight size={14} /></Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSelfMarkPresent} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <label className="form-field">
                  <span>Select course &amp; batch</span>
                  <select
                    value={checkinEnrollmentId}
                    onChange={(e) => setCheckinEnrollmentId(e.target.value)}
                  >
                    {eligibleEnrollments.map((opt) => (
                      <option key={opt.enrollmentId} value={opt.enrollmentId}>
                        {opt.courseName}{opt.batchName ? ` — ${opt.batchName}` : ''}
                      </option>
                    ))}
                  </select>
                </label>

                {activeCheckinOption && (
                  <div className="learning-card-meta" style={{ padding: '8px 10px', borderRadius: '8px', background: '#f8fafc' }}>
                    {activeCheckinOption.batchName && <span><Layers size={12} /> {activeCheckinOption.batchName}</span>}
                    {activeCheckinOption.batchSchedule && <span><Clock size={12} /> {activeCheckinOption.batchSchedule}</span>}
                    {activeCheckinOption.instructorName && <span><User size={12} /> {activeCheckinOption.instructorName}</span>}
                  </div>
                )}

                {todayRecordForSelectedOption ? (
                  <div className="day-record-item">
                    <div className="day-record-top">
                      <strong style={{ fontSize: '12px', color: '#26334a' }}>Already marked for today</strong>
                      <span className={`status-pill ${String(todayRecordForSelectedOption.status || '').toLowerCase()}`}>
                        <i />{todayRecordForSelectedOption.status}
                      </span>
                    </div>
                    <small style={{ color: '#64748b', fontSize: '10px' }}>
                      Recorded by {todayRecordForSelectedOption.markedBy || 'institution'}
                      {todayRecordForSelectedOption.remarks ? ` · ${todayRecordForSelectedOption.remarks}` : ''}
                    </small>
                  </div>
                ) : (
                  <>
                    <label className="form-field">
                      <span>Note <small>Optional</small></span>
                      <input
                        maxLength={300}
                        value={checkinRemarks}
                        onChange={(e) => setCheckinRemarks(e.target.value)}
                        placeholder="e.g. Attended morning session"
                      />
                    </label>
                    <button type="submit" className="button-primary" disabled={submittingCheckin}>
                      {submittingCheckin ? <RefreshCw className="spin" size={15} /> : <Check size={15} />}
                      {submittingCheckin ? 'Marking present…' : 'Mark myself Present'}
                    </button>
                  </>
                )}
              </form>
            )
          ) : (
            <p style={{ margin: '0 0 10px', color: '#64748b', fontSize: '11px', lineHeight: 1.55 }}>
              {selectedDate > today
                ? 'Future dates cannot be marked in advance.'
                : 'Self check-in is open for today only. Below are your recorded sessions for this date.'}
            </p>
          )}

          {selectedDayRecords.length > 0 && (
            <div className="day-records-list">
              {selectedDayRecords.map((rec) => (
                <div className="day-record-item" key={rec.id}>
                  <div className="day-record-top">
                    <strong style={{ fontSize: '11px', color: '#26334a' }}>
                      {rec.courseName}{rec.batchName ? ` · ${rec.batchName}` : ''}
                    </strong>
                    <span className={`status-pill ${String(rec.status || '').toLowerCase()}`}>
                      <i />{rec.status}
                    </span>
                  </div>
                  <small style={{ color: '#64748b', fontSize: '10px' }}>
                    {rec.remarks || 'No remarks'} · By {rec.markedBy || 'institution'}
                  </small>
                </div>
              ))}
            </div>
          )}
        </aside>
      </section>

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
            <p>Date-wise attendance recorded by you or your institution.</p>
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
                <th>COURSE / BATCH</th>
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
                      <span>Use the self check-in calendar above for today&apos;s session, or wait for your instructor to record attendance.</span>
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
                        <small>{record.courseCode}{record.batchName ? ` · ${record.batchName}` : ''}</small>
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
