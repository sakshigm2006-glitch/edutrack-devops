import { useCallback, useEffect, useState } from 'react';
import { BookOpen, ExternalLink, Plus, Search, Trash2, UserPlus, Users } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function CoursesPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [courses, setCourses] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [studentList, setStudentList] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [newCourse, setNewCourse] = useState({
    code: '',
    title: '',
    description: '',
    semester: 'Semester V',
    credits: 4,
    facultyId: ''
  });

  const [selectedCourse, setSelectedCourse] = useState(null);
  const [enrollStudentId, setEnrollStudentId] = useState('');
  const [materialForm, setMaterialForm] = useState({ title: '', description: '', resourceUrl: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/courses', { params: search ? { search } : {} });
      setCourses(res.data.courses || []);

      if (user.role === 'admin') {
        const [facRes, stuRes] = await Promise.all([
          api.get('/users', { params: { role: 'faculty' } }),
          api.get('/users', { params: { role: 'student' } })
        ]);
        setFacultyList(facRes.data.users || []);
        setStudentList(stuRes.data.users || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, [search, toast, user.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      await api.post('/courses', newCourse);
      toast.success('Course created');
      setShowCreate(false);
      setNewCourse({
        code: '',
        title: '',
        description: '',
        semester: 'Semester V',
        credits: 4,
        facultyId: ''
      });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create course');
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    try {
      await api.delete(`/courses/${courseId}`);
      toast.success('Course deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete course');
    }
  };

  const handleEnroll = async (courseId, studentId) => {
    try {
      const res = await api.post(`/courses/${courseId}/enroll`, studentId ? { studentId } : {});
      toast.success('Enrolled successfully');
      setEnrollStudentId('');
      if (selectedCourse && selectedCourse._id === courseId) {
        setSelectedCourse(res.data.course);
      }
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enrollment failed');
    }
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const res = await api.post(`/courses/${selectedCourse._id}/materials`, materialForm);
      toast.success('Course material added');
      setSelectedCourse({ ...selectedCourse, materials: res.data.materials });
      setMaterialForm({ title: '', description: '', resourceUrl: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add material');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Courses & Materials</h2>
          <p className="text-sm text-slate-500">
            Browse courses, manage enrollments, and access learning resources.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code or title..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          {user.role === 'admin' && (
            <button
              onClick={() => setShowCreate((s) => !s)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              New Course
            </button>
          )}
        </div>
      </div>

      {showCreate && user.role === 'admin' && (
        <form
          onSubmit={handleCreateCourse}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
        >
          <h3 className="font-semibold text-slate-800">Create New Course</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              placeholder="Course Code (e.g. AI502)"
              value={newCourse.code}
              onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="Course Title"
              value={newCourse.title}
              onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm sm:col-span-2"
            />
          </div>
          <textarea
            required
            rows={2}
            placeholder="Course description..."
            value={newCourse.description}
            onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              placeholder="Semester"
              value={newCourse.semester}
              onChange={(e) => setNewCourse({ ...newCourse, semester: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="number"
              min={1}
              max={10}
              value={newCourse.credits}
              onChange={(e) => setNewCourse({ ...newCourse, credits: Number(e.target.value) })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <select
              value={newCourse.facultyId}
              onChange={(e) => setNewCourse({ ...newCourse, facultyId: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Assign Faculty (optional)</option>
              {facultyList.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.name} ({f.department})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Create Course
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading courses...</p>
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No courses found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => {
            const isEnrolled = course.students?.some((s) => s._id === user._id || s === user._id);
            return (
              <div
                key={course._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                      {course.code}
                    </span>
                    <span className="text-xs text-slate-500">
                      {course.semester} • {course.credits} Cr
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 mt-3">{course.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{course.description}</p>
                  <div className="mt-4 space-y-1 text-xs text-slate-500">
                    <p>
                      Faculty:{' '}
                      <span className="font-medium text-slate-700">
                        {course.faculty?.name || 'Unassigned'}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      {course.students?.length || 0} enrolled students •{' '}
                      {course.materials?.length || 0} materials
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => setSelectedCourse(course)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Details & Materials
                  </button>

                  {user.role === 'student' && !isEnrolled && (
                    <button
                      onClick={() => handleEnroll(course._id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      Enroll
                    </button>
                  )}
                  {user.role === 'student' && isEnrolled && (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">
                      Enrolled
                    </span>
                  )}
                  {user.role === 'admin' && (
                    <button
                      onClick={() => handleDeleteCourse(course._id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      title="Delete Course"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedCourse && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                  {selectedCourse.code}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-2">{selectedCourse.title}</h3>
                <p className="text-xs text-slate-600 mt-1">{selectedCourse.description}</p>
              </div>
              <button
                onClick={() => setSelectedCourse(null)}
                className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-semibold"
              >
                Close
              </button>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-sm text-slate-800">Course Materials</h4>
              {selectedCourse.materials?.length === 0 ? (
                <p className="text-xs text-slate-500">No materials posted yet.</p>
              ) : (
                <ul className="space-y-2">
                  {selectedCourse.materials.map((m) => (
                    <li
                      key={m._id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-800">{m.title}</p>
                        {m.description && <p className="text-xs text-slate-500">{m.description}</p>}
                      </div>
                      <a
                        href={m.resourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline shrink-0"
                      >
                        Open <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              {(user.role === 'admin' || user.role === 'faculty') && (
                <form onSubmit={handleAddMaterial} className="pt-2 space-y-2 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-700">Add Material</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      required
                      placeholder="Material title"
                      value={materialForm.title}
                      onChange={(e) => setMaterialForm({ ...materialForm, title: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <input
                      required
                      placeholder="Resource URL (https://...)"
                      value={materialForm.resourceUrl}
                      onChange={(e) =>
                        setMaterialForm({ ...materialForm, resourceUrl: e.target.value })
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                  >
                    Add Material
                  </button>
                </form>
              )}
            </div>

            <div className="space-y-3 border-t border-slate-200 pt-4">
              <h4 className="font-semibold text-sm text-slate-800">
                Enrolled Students ({selectedCourse.students?.length || 0})
              </h4>
              {user.role === 'admin' && (
                <div className="flex gap-2">
                  <select
                    value={enrollStudentId}
                    onChange={(e) => setEnrollStudentId(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="">Select student to enroll...</option>
                    {studentList.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} ({s.enrollmentId || s.email})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!enrollStudentId}
                    onClick={() => handleEnroll(selectedCourse._id, enrollStudentId)}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Enroll
                  </button>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {selectedCourse.students?.map((s) => (
                  <span
                    key={s._id}
                    className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                  >
                    {s.name} {s.enrollmentId ? `(${s.enrollmentId})` : ''}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
