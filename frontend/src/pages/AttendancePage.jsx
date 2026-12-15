import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AttendancePage() {
  const { user } = useAuth();
  const toast = useToast();

  const [studentData, setStudentData] = useState(null);
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [statuses, setStatuses] = useState({});
  const [courseHistory, setCourseHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadFacultyCourses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/courses');
      const list = res.data.courses || [];
      setCourses(list);
      if (list.length > 0 && !selectedCourseId) {
        setSelectedCourseId(list[0]._id);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId, toast]);

  const loadCourseHistory = useCallback(async (cId) => {
    if (!cId) return;
    try {
      const res = await api.get(`/attendance/course/${cId}`);
      setCourseHistory(res.data.records || []);
    } catch {
      setCourseHistory([]);
    }
  }, []);

  useEffect(() => {
    if (user.role === 'student') {
      api
        .get('/attendance/my')
        .then((res) => setStudentData(res.data))
        .catch((err) => toast.error(err.response?.data?.message || 'Failed to load attendance'))
        .finally(() => setLoading(false));
    } else {
      loadFacultyCourses();
    }
  }, [loadFacultyCourses, toast, user.role]);

  useEffect(() => {
    if (user.role !== 'student' && selectedCourseId) {
      loadCourseHistory(selectedCourseId);
      const course = courses.find((c) => c._id === selectedCourseId);
      if (course) {
        const defaults = {};
        for (const s of course.students || []) {
          defaults[s._id] = 'present';
        }
        setStatuses(defaults);
      }
    }
  }, [courses, loadCourseHistory, selectedCourseId, user.role]);

  const handleMarkSubmit = async (e) => {
    e.preventDefault();
    const course = courses.find((c) => c._id === selectedCourseId);
    if (!course || !course.students?.length) {
      toast.error('No enrolled students in this course');
      return;
    }

    const records = course.students.map((s) => ({
      studentId: s._id,
      status: statuses[s._id] || 'present'
    }));

    try {
      await api.post('/attendance', { courseId: selectedCourseId, date, records });
      toast.success(`Attendance saved for ${course.code} on ${date}`);
      loadCourseHistory(selectedCourseId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record attendance');
    }
  };

  const handleStatusToggle = async (recordId, nextStatus) => {
    try {
      await api.put(`/attendance/${recordId}`, { status: nextStatus });
      toast.success('Attendance updated');
      loadCourseHistory(selectedCourseId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update record');
    }
  };

  if (loading) {
    return <p className="text-sm text-slate-500">Loading attendance...</p>;
  }

  if (user.role === 'student') {
    const byCourse = studentData?.byCourse || [];
    const history = studentData?.history || [];
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">My Attendance</h2>
            <p className="text-sm text-slate-500">Course-wise attendance percentage and history.</p>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-sm">
            Overall: {studentData?.overallPercentage ?? 0}%
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {byCourse.map((c) => (
            <div key={c.courseId} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                {c.code}
              </span>
              <h3 className="font-semibold text-slate-900 mt-2">{c.title}</h3>
              <p className="text-2xl font-bold text-slate-900 mt-2">{c.percentage}%</p>
              <p className="text-xs text-slate-500 mt-1">
                Present: {c.present} • Late: {c.late} • Absent: {c.absent} (Total {c.total})
              </p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-100 font-semibold text-slate-800 text-sm">
            Attendance History
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Course</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h) => (
                  <tr key={h._id}>
                    <td className="px-5 py-3 font-medium text-slate-800">{h.date}</td>
                    <td className="px-5 py-3 text-slate-600">
                      {h.course?.code} - {h.course?.title}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                          h.status === 'present'
                            ? 'bg-emerald-100 text-emerald-700'
                            : h.status === 'late'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {h.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  const activeCourse = courses.find((c) => c._id === selectedCourseId);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Attendance Management</h2>
        <p className="text-sm text-slate-500">
          Select a course and date to mark attendance or update past records.
        </p>
      </div>

      <form
        onSubmit={handleMarkSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Course</label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.code} - {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        {activeCourse?.students?.length > 0 ? (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {activeCourse.students.map((s) => (
              <div key={s._id} className="px-4 py-3 flex items-center justify-between gap-3 bg-white">
                <div>
                  <p className="text-sm font-medium text-slate-800">{s.name}</p>
                  <p className="text-xs text-slate-500">{s.enrollmentId || s.email}</p>
                </div>
                <select
                  value={statuses[s._id] || 'present'}
                  onChange={(e) => setStatuses({ ...statuses, [s._id]: e.target.value })}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-slate-50"
                >
                  <option value="present">Present</option>
                  <option value="late">Late</option>
                  <option value="absent">Absent</option>
                </select>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No students enrolled in this course.</p>
        )}

        <button
          type="submit"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
        >
          <CalendarCheck className="w-4 h-4" /> Save Attendance
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100 font-semibold text-slate-800 text-sm">
          Recorded Attendance History ({activeCourse?.code || ''})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {courseHistory.map((rec) => (
                <tr key={rec._id}>
                  <td className="px-5 py-3 font-medium">{rec.date}</td>
                  <td className="px-5 py-3">
                    {rec.student?.name} ({rec.student?.enrollmentId || rec.student?.email})
                  </td>
                  <td className="px-5 py-3 uppercase text-xs font-bold">{rec.status}</td>
                  <td className="px-5 py-3">
                    <select
                      value={rec.status}
                      onChange={(e) => handleStatusToggle(rec._id, e.target.value)}
                      className="px-2 py-1 rounded-lg border border-slate-300 text-xs"
                    >
                      <option value="present">present</option>
                      <option value="late">late</option>
                      <option value="absent">absent</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
