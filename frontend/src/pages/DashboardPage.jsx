import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  Clock,
  FileText,
  GraduationCap,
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
        <div>
          <h2 className="text-xl font-bold text-slate-900">Student Dashboard</h2>
          <p className="text-sm text-slate-500">
            Track your enrolled courses, upcoming deadlines, attendance, and grades.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Enrolled Courses"
            value={summary.enrolledCourses}
            icon={BookOpen}
            accent="indigo"
          />
          <StatCard
            title="Pending Assignments"
            value={summary.pendingAssignments}
            subtitle={`${summary.submittedAssignments}/${summary.totalAssignments} submitted`}
            icon={Clock}
            accent="amber"
          />
          <StatCard
            title="Attendance Rate"
            value={`${summary.attendancePercentage}%`}
            icon={CalendarCheck}
            accent="emerald"
          />
          <StatCard
            title="Average Grade"
            value={`${summary.averageGradePercentage}%`}
            subtitle={`Overall Progress: ${summary.overallProgress}%`}
            icon={Award}
            accent="sky"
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
                    <li key={a._id} className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                      <p className="text-xs font-semibold text-slate-800">{a.title}</p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {a.course?.code} • Due {new Date(a.deadline).toLocaleDateString()}
                      </p>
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
                    <li
                      key={g._id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <span className="text-xs font-medium text-slate-700 truncate pr-2">
                        {g.assignment?.title}
                      </span>
                      <span className="text-xs font-bold text-indigo-600 shrink-0">
                        {g.marks}/{g.assignment?.maxMarks}
                      </span>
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
        <div>
          <h2 className="text-xl font-bold text-slate-900">Faculty Dashboard</h2>
          <p className="text-sm text-slate-500">
            Manage your assigned courses, pending evaluations, and student engagement.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Assigned Courses" value={summary.assignedCourses} icon={BookOpen} accent="indigo" />
          <StatCard title="Total Students" value={summary.totalStudents} icon={Users} accent="emerald" />
          <StatCard title="Assignments Created" value={summary.totalAssignments} icon={FileText} accent="sky" />
          <StatCard
            title="Pending Evaluations"
            value={summary.pendingEvaluations}
            icon={CheckSquare}
            accent="amber"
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
                  <li key={s._id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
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
      <div>
        <h2 className="text-xl font-bold text-slate-900">Administrator Dashboard</h2>
        <p className="text-sm text-slate-500">
          Platform-wide overview of students, faculty, courses, and academic activity.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Students" value={summary.totalStudents} icon={GraduationCap} accent="emerald" />
        <StatCard title="Total Faculty" value={summary.totalFaculty} icon={Users} accent="sky" />
        <StatCard title="Total Courses" value={summary.totalCourses} icon={BookOpen} accent="indigo" />
        <StatCard
          title="Assignments / Graded"
          value={`${summary.totalAssignments} / ${summary.evaluatedSubmissions}`}
          subtitle={`${summary.totalSubmissions} total submissions`}
          icon={FileText}
          accent="amber"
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
                <li key={act._id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-xs font-semibold text-slate-800">
                    {act.student?.name} ({act.course?.code})
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {act.status === 'evaluated' ? 'Evaluated' : 'Submitted'}: {act.assignment?.title}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
