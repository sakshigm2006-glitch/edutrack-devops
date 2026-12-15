import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  Clock,
  FileText,
  GraduationCap,
  TrendingUp,
  Users
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import api from '../api/client';
import StatCard from '../components/StatCard';
import { useToast } from '../context/ToastContext';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/reports/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-sm text-slate-500">
        Loading dashboard analytics...
      </div>
    );
  }

  if (!data) return null;

  if (data.role === 'student') {
    const { summary, coursePerformance = [], upcomingDeadlines = [], recentGrades = [] } = data;
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Student Dashboard</h2>
            <p className="text-sm text-slate-500">
              Click any card to open your courses, assignments, attendance, or progress report.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => navigate('/courses')}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              My Courses & Videos
            </button>
            <button
              onClick={() => navigate('/attendance')}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
            >
              View Attendance
            </button>
            <button
              onClick={() => navigate('/progress')}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1"
            >
              <TrendingUp className="w-3.5 h-3.5" /> Progress Report
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Enrolled Courses"
            value={summary.enrolledCourses}
            icon={BookOpen}
            accent="indigo"
            onClick={() => navigate('/courses')}
          />
          <StatCard
            title="Pending Assignments"
            value={summary.pendingAssignments}
            subtitle={`${summary.submittedAssignments}/${summary.totalAssignments} submitted`}
            icon={Clock}
            accent="amber"
            onClick={() => navigate('/assignments')}
          />
          <StatCard
            title="Attendance Rate"
            value={`${summary.attendancePercentage}%`}
            icon={CalendarCheck}
            accent="emerald"
            onClick={() => navigate('/attendance')}
          />
          <StatCard
            title="Average Grade"
            value={`${summary.averageGradePercentage}%`}
            subtitle={`Overall Progress: ${summary.overallProgress}%`}
            icon={Award}
            accent="sky"
            onClick={() => navigate('/progress')}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-semibold text-slate-800 mb-4">Course-Wise Grades & Attendance (%)</h3>
            <div className="h-72">
              {coursePerformance.length === 0 ? (
                <p className="text-sm text-slate-500">Enroll in a course to see analytics.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={coursePerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="code" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="gradePercentage" name="Grades %" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    <Bar
                      dataKey="attendancePercentage"
                      name="Attendance %"
                      fill="#10b981"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
            <div>
              <h3 className="font-semibold text-slate-800 mb-3">Upcoming Deadlines</h3>
              {upcomingDeadlines.length === 0 ? (
                <p className="text-xs text-slate-500">No pending upcoming deadlines.</p>
              ) : (
                <ul className="space-y-2.5">
                  {upcomingDeadlines.map((a) => (
                    <li key={a._id}>
                      <button
                        type="button"
                        onClick={() => navigate('/assignments')}
                        className="w-full text-left p-3 rounded-xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-100 transition-colors"
                      >
                        <p className="text-xs font-semibold text-slate-800">{a.title}</p>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          {a.course?.code} • Due {new Date(a.deadline).toLocaleDateString()}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="font-semibold text-slate-800 mb-3">Recent Grades</h3>
              {recentGrades.length === 0 ? (
                <p className="text-xs text-slate-500">No evaluated assignments yet.</p>
              ) : (
                <ul className="space-y-2">
                  {recentGrades.map((g) => (
                    <li key={g._id}>
                      <button
                        type="button"
                        onClick={() => navigate('/assignments')}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors"
                      >
                        <span className="text-xs font-medium text-slate-700 truncate pr-2">
                          {g.assignment?.title}
                        </span>
                        <span className="text-xs font-bold text-indigo-600 shrink-0">
                          {g.marks}/{g.assignment?.maxMarks}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (data.role === 'faculty') {
    const { summary, courseChart = [], recentSubmissions = [] } = data;
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Faculty Dashboard</h2>
            <p className="text-sm text-slate-500">
              Manage assigned courses, upload videos & PDFs, mark attendance, and grade work.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => navigate('/courses')}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              Add Videos / PDFs
            </button>
            <button
              onClick={() => navigate('/assignments')}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
            >
              Create & Grade Assignments
            </button>
            <button
              onClick={() => navigate('/attendance')}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
            >
              Mark Attendance
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Assigned Courses"
            value={summary.assignedCourses}
            icon={BookOpen}
            accent="indigo"
            onClick={() => navigate('/courses')}
          />
          <StatCard
            title="Total Students"
            value={summary.totalStudents}
            icon={Users}
            accent="emerald"
            onClick={() => navigate('/attendance')}
          />
          <StatCard
            title="Assignments Created"
            value={summary.totalAssignments}
            icon={FileText}
            accent="sky"
            onClick={() => navigate('/assignments')}
          />
          <StatCard
            title="Pending Evaluations"
            value={summary.pendingEvaluations}
            icon={CheckSquare}
            accent="amber"
            onClick={() => navigate('/assignments')}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-semibold text-slate-800 mb-4">Course Enrollment vs Submissions</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={courseChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="code" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="students" name="Students" fill="#0284c7" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="submissions" name="Submissions" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-semibold text-slate-800 mb-3">Recent Submissions</h3>
            {recentSubmissions.length === 0 ? (
              <p className="text-xs text-slate-500">No student submissions yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {recentSubmissions.map((s) => (
                  <li key={s._id}>
                    <button
                      type="button"
                      onClick={() => navigate('/assignments')}
                      className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-800">{s.student?.name}</span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            s.status === 'evaluated'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {s.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {s.course?.code} • {s.assignment?.title}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Admin Dashboard
  const { summary, enrollmentChart = [], recentActivity = [] } = data;
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Administrator Dashboard</h2>
          <p className="text-sm text-slate-500">
            Click any card to manage students, faculty, courses, attendance, or assignments.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate('/courses')}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            Manage Courses & Resources
          </button>
          <button
            onClick={() => navigate('/users')}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            Manage Users
          </button>
          <button
            onClick={() => navigate('/attendance')}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            Attendance Records
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Students"
          value={summary.totalStudents}
          icon={GraduationCap}
          accent="emerald"
          onClick={() => navigate('/users?role=student')}
        />
        <StatCard
          title="Total Faculty"
          value={summary.totalFaculty}
          icon={Users}
          accent="sky"
          onClick={() => navigate('/users?role=faculty')}
        />
        <StatCard
          title="Total Courses"
          value={summary.totalCourses}
          icon={BookOpen}
          accent="indigo"
          onClick={() => navigate('/courses')}
        />
        <StatCard
          title="Assignments / Graded"
          value={`${summary.totalAssignments} / ${summary.evaluatedSubmissions}`}
          subtitle={`${summary.totalSubmissions} total submissions`}
          icon={FileText}
          accent="amber"
          onClick={() => navigate('/assignments')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h3 className="font-semibold text-slate-800 mb-4">Students Enrolled per Course</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={enrollmentChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="code" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="students" name="Enrolled Students" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h3 className="font-semibold text-slate-800 mb-3">Recent Platform Activity</h3>
          {recentActivity.length === 0 ? (
            <p className="text-xs text-slate-500">No activity recorded yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {recentActivity.map((act) => (
                <li key={act._id}>
                  <button
                    type="button"
                    onClick={() => navigate('/assignments')}
                    className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors"
                  >
                    <p className="text-xs font-semibold text-slate-800">
                      {act.student?.name} ({act.course?.code})
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {act.status === 'evaluated' ? 'Evaluated' : 'Submitted'}: {act.assignment?.title}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
