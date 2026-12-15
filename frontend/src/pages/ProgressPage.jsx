import { useEffect, useState } from 'react';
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
import { useToast } from '../context/ToastContext';

export default function ProgressPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/reports/progress')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load progress report'))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <p className="text-sm text-slate-500">Generating academic report...</p>;
  if (!data) return null;

  const { summary, coursePerformance = [] } = data;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Academic Progress & Report</h2>
        <p className="text-sm text-slate-500">
          Consolidated course-wise grades, assignment completion, and attendance analytics.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-800">Overall Academic Progress Index</span>
          <span className="text-2xl font-bold text-indigo-600">{summary.overallProgress}%</span>
        </div>
        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 rounded-full transition-all"
            style={{ width: `${summary.overallProgress}%` }}
          />
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 text-center">
          <div className="p-3 rounded-xl bg-slate-50">
            <p className="text-xs text-slate-500">Assignment Completion</p>
            <p className="text-lg font-bold text-slate-900">{summary.completionPercentage}%</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50">
            <p className="text-xs text-slate-500">Average Grades</p>
            <p className="text-lg font-bold text-slate-900">{summary.averageGradePercentage}%</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50">
            <p className="text-xs text-slate-500">Attendance</p>
            <p className="text-lg font-bold text-slate-900">{summary.attendancePercentage}%</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h3 className="font-semibold text-slate-800 mb-4">Course-Wise Performance Comparison</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={coursePerformance}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="code" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Legend />
              <Bar dataKey="gradePercentage" name="Grade %" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              <Bar
                dataKey="attendancePercentage"
                name="Attendance %"
                fill="#10b981"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="px-5 py-3">Course</th>
              <th className="px-5 py-3">Faculty</th>
              <th className="px-5 py-3">Assignments</th>
              <th className="px-5 py-3">Grade %</th>
              <th className="px-5 py-3">Attendance %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {coursePerformance.map((c) => (
              <tr key={c.courseId}>
                <td className="px-5 py-3 font-semibold text-slate-800">
                  {c.code} - {c.title}
                </td>
                <td className="px-5 py-3 text-slate-600">{c.facultyName}</td>
                <td className="px-5 py-3">
                  {c.completedAssignments}/{c.totalAssignments}
                </td>
                <td className="px-5 py-3 font-semibold text-indigo-600">{c.gradePercentage}%</td>
                <td className="px-5 py-3 font-semibold text-emerald-600">
                  {c.attendancePercentage}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
