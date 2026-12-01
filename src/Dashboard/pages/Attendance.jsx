import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  RefreshCw,
  Search,
  Users,
} from 'react-feather';
import { toast, ToastContainer } from 'react-toastify';
import { masterApi, studentApi } from '../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

const PAGE_SIZE = 10;
const STATUS_OPTIONS = [
  { value: 'PRESENT', label: 'Present' },
  { value: 'LATE', label: 'Late' },
  { value: 'ABSENT', label: 'Absent' },
  { value: 'EXCUSED', label: 'Excused' },
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function getApiMessage(error, fallback) {
  const data = error.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0];
    if (first) return first;
  }
  return data?.message || fallback;
}

export default function AdminAttendance() {
  const [activeTab, setActiveTab] = useState('mark');
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [roster, setRoster] = useState([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [rosterError, setRosterError] = useState('');
  const [saving, setSaving] = useState(false);

  // Register tab state
  const [records, setRecords] = useState([]);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [registerCourseId, setRegisterCourseId] = useState('');
  const [registerStatus, setRegisterStatus] = useState('');
  const [registerSearch, setRegisterSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(registerSearch.trim());
      setPage(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [registerSearch]);

  useEffect(() => {
    let active = true;
    masterApi.get('/course/get-list', { params: { offset: 0, limit: 100 } })
      .then((response) => {
        if (!active) return;
        const list = Array.isArray(response.data?.data) ? response.data.data : [];
        setCourses(list);
        const firstActive = list.find((course) => course.status !== false) || list[0];
        if (firstActive) {
          setSelectedCourseId(String(firstActive.id));
        }
      })
      .catch(() => {
        if (active) setRosterError('Unable to load courses for attendance.');
      });
    return () => { active = false; };
  }, []);

  const loadSessionSheet = useCallback(async () => {
    if (!selectedCourseId || !selectedDate) {
      setRoster([]);
      return;
    }
    setRosterLoading(true);
    setRosterError('');
    try {
      const response = await studentApi.get('/attendance/session-sheet', {
        params: {
          courseId: Number(selectedCourseId),
          ...(selectedBatchId ? { batchId: Number(selectedBatchId) } : {}),
          date: selectedDate,
        },
      });
      const list = response.data?.data;
      setRoster(Array.isArray(list) ? list : []);
    } catch (requestError) {
      setRoster([]);
      setRosterError(getApiMessage(requestError, 'Could not load the enrolled roster for this course.'));
    } finally {
      setRosterLoading(false);
    }
  }, [selectedCourseId, selectedBatchId, selectedDate]);

  useEffect(() => {
    loadSessionSheet();
  }, [loadSessionSheet]);

  const fetchRegister = useCallback(async () => {
    setRegisterLoading(true);
    setRegisterError('');
    try {
      const response = await studentApi.get('/attendance/get-list', {
        params: {
          offset: page,
          limit: PAGE_SIZE,
          ...(registerCourseId ? { courseId: Number(registerCourseId) } : {}),
          ...(registerStatus ? { status: registerStatus } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        },
      });
      const list = response.data?.data;
      setRecords(Array.isArray(list) ? list : []);
      setTotalItems(Number(response.data?.totalItems ?? 0));
      setPageCount(Number(response.data?.totalPages ?? 0));
    } catch (requestError) {
      setRecords([]);
      setTotalItems(0);
      setPageCount(0);
      setRegisterError(getApiMessage(requestError, 'Attendance register could not be loaded.'));
    } finally {
      setRegisterLoading(false);
    }
  }, [page, registerCourseId, registerStatus, debouncedSearch]);

  useEffect(() => {
    if (activeTab === 'register') {
      fetchRegister();
    }
  }, [activeTab, fetchRegister]);

  const rosterStats = useMemo(() => {
    const counts = { PRESENT: 0, LATE: 0, ABSENT: 0, EXCUSED: 0 };
    roster.forEach((entry) => {
      if (counts[entry.status] !== undefined) counts[entry.status] += 1;
    });
    return counts;
  }, [roster]);

  const alreadyMarkedCount = useMemo(
    () => roster.filter((entry) => entry.alreadyMarked).length,
    [roster],
  );

  const updateRosterEntry = (studentId, patch) => {
    setRoster((current) => current.map((entry) => (
      entry.studentId === studentId ? { ...entry, ...patch } : entry
    )));
  };

  const markAll = (status) => {
    setRoster((current) => current.map((entry) => ({ ...entry, status })));
  };

  const handleSaveSession = async () => {
    if (!selectedCourseId || !selectedDate || roster.length === 0) return;
    setSaving(true);
    try {
      const response = await studentApi.post('/attendance/mark-bulk', {
        courseId: Number(selectedCourseId),
        ...(selectedBatchId ? { batchId: Number(selectedBatchId) } : {}),
        attendanceDate: selectedDate,
        entries: roster.map((entry) => ({
          studentId: entry.studentId,
          status: entry.status,
          remarks: entry.remarks?.trim() || null,
        })),
      });
      toast.success(response.data?.message || 'Attendance saved.');
      loadSessionSheet();
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Unable to save attendance.'));
    } finally {
      setSaving(false);
    }
  };

  const selectedCourse = courses.find((c) => String(c.id) === String(selectedCourseId));
  const sessionBatches = Array.isArray(selectedCourse?.batches) ? selectedCourse.batches : [];

  return (
    <div className="dashboard-page">
      <ToastContainer position="top-right" autoClose={2800} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> ACADEMIC MANAGEMENT</div>
          <h1>Attendance</h1>
          <p>Mark daily session attendance for enrolled students and review historical records.</p>
        </div>
        <div className="filter-tab-group" role="tablist" aria-label="Attendance views">
          <button type="button" className={activeTab === 'mark' ? 'active' : ''} onClick={() => setActiveTab('mark')}>Mark attendance</button>
          <button type="button" className={activeTab === 'register' ? 'active' : ''} onClick={() => setActiveTab('register')}>Attendance register</button>
        </div>
      </div>

      {activeTab === 'mark' ? (
        <>
          <section className="surface-card attendance-session-bar">
            <div className="attendance-session-fields">
              <label className="form-field">
                <span>Course</span>
                <select
                  value={selectedCourseId}
                  onChange={(e) => {
                    setSelectedCourseId(e.target.value);
                    setSelectedBatchId('');
                  }}
                >
                  <option value="">Select course</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.courseName} ({course.courseId})
                    </option>
                  ))}
                </select>
              </label>
              {sessionBatches.length > 0 && (
                <label className="form-field">
                  <span>Batch</span>
                  <select value={selectedBatchId} onChange={(e) => setSelectedBatchId(e.target.value)}>
                    <option value="">All batches</option>
                    {sessionBatches.map((batch) => (
                      <option key={batch.id} value={batch.id}>
                        {batch.batchName}{batch.instructorName ? ` · ${batch.instructorName}` : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="form-field">
                <span>Session date</span>
                <input
                  type="date"
                  max={todayIso()}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </label>
            </div>
            <div className="attendance-bulk-actions">
              <button type="button" className="button-secondary" disabled={!roster.length || saving} onClick={() => markAll('PRESENT')}>All present</button>
              <button type="button" className="button-secondary" disabled={!roster.length || saving} onClick={() => markAll('ABSENT')}>All absent</button>
              <button type="button" className="button-primary" disabled={!roster.length || saving} onClick={handleSaveSession}>
                {saving ? <RefreshCw className="spin" size={16} /> : <Check size={16} />} {saving ? 'Saving…' : 'Save attendance'}
              </button>
            </div>
          </section>

          <div className="student-summary-grid">
            <div className="student-summary-card">
              <span className="student-summary-icon blue"><Users size={18} /></span>
              <div><small>Enrolled roster</small><strong>{rosterLoading ? '—' : roster.length}</strong></div>
            </div>
            <div className="student-summary-card">
              <span className="student-summary-icon green"><CheckCircle size={18} /></span>
              <div><small>Present / Late</small><strong>{rosterLoading ? '—' : rosterStats.PRESENT + rosterStats.LATE}</strong></div>
            </div>
            <div className="student-summary-card">
              <span className="student-summary-icon amber"><Clipboard size={18} /></span>
              <div><small>Absent / Excused</small><strong>{rosterLoading ? '—' : rosterStats.ABSENT + rosterStats.EXCUSED}</strong></div>
            </div>
          </div>

          <section className="surface-card data-table-card">
            <div className="table-toolbar">
              <div>
                <h2>Session attendance sheet</h2>
                <p>
                  {alreadyMarkedCount > 0
                    ? `${alreadyMarkedCount} record(s) already saved for ${formatDate(selectedDate)} · saving updates existing entries.`
                    : `Select status for each enrolled student on ${formatDate(selectedDate)}.`}
                </p>
              </div>
            </div>

            {rosterError && (
              <div className="inline-error">
                <AlertCircle size={16} />
                <span>{rosterError}</span>
                <button type="button" onClick={loadSessionSheet}>Retry</button>
              </div>
            )}

            <div className="table-scroll-wrap">
              <table className="enterprise-table">
                <thead>
                  <tr>
                    <th>STUDENT</th>
                    <th>REGISTRATION ID</th>
                    <th>BATCH</th>
                    <th>STATUS</th>
                    <th>REMARKS</th>
                  </tr>
                </thead>
                <tbody>
                  {rosterLoading ? (
                    <tr><td colSpan="5"><div className="table-state"><span className="loading-spinner" /> Loading enrolled students…</div></td></tr>
                  ) : roster.length === 0 ? (
                    <tr>
                      <td colSpan="5">
                        <div className="table-state">
                          <Calendar size={22} />
                          <strong>{selectedCourseId ? 'No enrolled students in this course' : 'Select a course'}</strong>
                          <span>{selectedCourseId ? 'Enrol students into this course first to mark attendance.' : 'Choose a course and date to load the roster.'}</span>
                        </div>
                      </td>
                    </tr>
                  ) : roster.map((entry) => (
                    <tr key={entry.studentId}>
                      <td>
                        <div className="table-primary-cell">
                          <span>
                            <strong>{entry.studentName}</strong>
                            <small>{entry.studentEmail}</small>
                          </span>
                        </div>
                      </td>
                      <td><span className="id-chip">{entry.studentRegNo}</span></td>
                      <td>{entry.batchName || '—'}</td>
                      <td>
                        <div className="attendance-choice-group" role="group" aria-label={`Attendance status for ${entry.studentName}`}>
                          {STATUS_OPTIONS.map((option) => (
                            <button
                              key={option.value}
                              type="button"
                              className={`attendance-choice-btn ${entry.status === option.value ? `selected ${option.value}` : ''}`}
                              onClick={() => updateRosterEntry(entry.studentId, { status: option.value })}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td>
                        <input
                          className="attendance-remarks-input"
                          maxLength={300}
                          value={entry.remarks || ''}
                          onChange={(e) => updateRosterEntry(entry.studentId, { remarks: e.target.value })}
                          placeholder="Optional note…"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="surface-card data-table-card">
          <div className="table-toolbar">
            <div>
              <h2>Attendance register</h2>
              <p>Complete history of marked student attendance sessions.</p>
            </div>
            <div className="table-toolbar-controls">
              <select
                className="table-filter-select"
                aria-label="Filter by course"
                value={registerCourseId}
                onChange={(e) => {
                  setRegisterCourseId(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">All courses</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.courseName}</option>
                ))}
              </select>
              <select
                className="table-filter-select"
                aria-label="Filter by status"
                value={registerStatus}
                onChange={(e) => {
                  setRegisterStatus(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">All statuses</option>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <label className="table-search">
                <Search size={16} />
                <input value={registerSearch} onChange={(e) => setRegisterSearch(e.target.value)} placeholder="Search student or course…" />
              </label>
            </div>
          </div>

          {registerError && (
            <div className="inline-error">
              <AlertCircle size={16} />
              <span>{registerError}</span>
              <button type="button" onClick={fetchRegister}>Retry</button>
            </div>
          )}

          <div className="table-scroll-wrap">
            <table className="enterprise-table">
              <thead>
                <tr>
                  <th>DATE</th>
                  <th>STUDENT</th>
                  <th>COURSE</th>
                  <th>STATUS</th>
                  <th>REMARKS</th>
                  <th>RECORDED BY</th>
                </tr>
              </thead>
              <tbody>
                {registerLoading ? (
                  <tr><td colSpan="6"><div className="table-state"><span className="loading-spinner" /> Loading attendance records…</div></td></tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      <div className="table-state">
                        <Calendar size={22} />
                        <strong>No attendance records found</strong>
                        <span>{debouncedSearch || registerCourseId || registerStatus ? 'Try adjusting your filters.' : 'Mark session attendance to populate the register.'}</span>
                      </div>
                    </td>
                  </tr>
                ) : records.map((record) => (
                  <tr key={record.id}>
                    <td>{formatDate(record.attendanceDate)}</td>
                    <td>
                      <div className="table-primary-cell">
                        <span>
                          <strong>{record.studentName}</strong>
                          <small>{record.studentRegNo}</small>
                        </span>
                      </div>
                    </td>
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

          <div className="table-footer">
            <span>Showing {records.length} of {totalItems} attendance record{totalItems === 1 ? '' : 's'}</span>
            <div className="pagination-controls">
              <button type="button" disabled={page <= 0 || registerLoading} onClick={() => setPage((c) => Math.max(0, c - 1))}><ChevronLeft size={16} /> Previous</button>
              <span>Page {page + 1}{pageCount ? ` of ${pageCount}` : ''}</span>
              <button type="button" disabled={registerLoading || pageCount === 0 || page + 1 >= pageCount} onClick={() => setPage((c) => c + 1)}>Next <ChevronRight size={16} /></button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
