import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Edit3,
  ExternalLink,
  FileText,
  Film,
  Link2,
  Plus,
  Search,
  StickyNote,
  Trash2,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

function getYoutubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export default function CoursesPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [courses, setCourses] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [studentList, setStudentList] = useState([]);
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState('all');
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

  const [editingCourse, setEditingCourse] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [enrollStudentId, setEnrollStudentId] = useState('');
  const [activeVideo, setActiveVideo] = useState(null);
  const [activeNote, setActiveNote] = useState(null);

  const [materialForm, setMaterialForm] = useState({
    title: '',
    description: '',
    materialType: 'video',
    resourceUrl: '',
    content: ''
  });
  const [materialFile, setMaterialFile] = useState(null);
  const [savingMaterial, setSavingMaterial] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/courses', {
        params: {
          ...(search ? { search } : {}),
          ...(user.role === 'student' && scope === 'enrolled' ? { scope: 'enrolled' } : {})
        }
      });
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
  }, [scope, search, toast, user.role]);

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

  const handleUpdateCourse = async (e) => {
    e.preventDefault();
    if (!editingCourse) return;
    try {
      await api.put(`/courses/${editingCourse._id}`, {
        title: editingCourse.title,
        description: editingCourse.description,
        semester: editingCourse.semester,
        credits: editingCourse.credits,
        ...(user.role === 'admin' ? { facultyId: editingCourse.facultyId || '' } : {})
      });
      toast.success('Course updated');
      setEditingCourse(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update course');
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

  const handleUnenroll = async (courseId, studentId) => {
    try {
      const res = await api.delete(`/courses/${courseId}/enroll/${studentId}`);
      toast.success('Student removed from course');
      if (selectedCourse && selectedCourse._id === courseId && res.data.course) {
        setSelectedCourse(res.data.course);
      }
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove student');
    }
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    if (!selectedCourse) return;
    setSavingMaterial(true);
    try {
      const formData = new FormData();
      formData.append('title', materialForm.title);
      formData.append('description', materialForm.description);
      formData.append('materialType', materialForm.materialType);
      if (materialForm.resourceUrl) formData.append('resourceUrl', materialForm.resourceUrl);
      if (materialForm.content) formData.append('content', materialForm.content);
      if (materialFile) formData.append('file', materialFile);

      const res = await api.post(`/courses/${selectedCourse._id}/materials`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Course resource added');
      setSelectedCourse({ ...selectedCourse, materials: res.data.materials });
      setMaterialForm({
        title: '',
        description: '',
        materialType: 'video',
        resourceUrl: '',
        content: ''
      });
      setMaterialFile(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add resource');
    } finally {
      setSavingMaterial(false);
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    if (!selectedCourse || !window.confirm('Remove this resource?')) return;
    try {
      const res = await api.delete(`/courses/${selectedCourse._id}/materials/${materialId}`);
      toast.success('Resource removed');
      setSelectedCourse({ ...selectedCourse, materials: res.data.materials });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove resource');
    }
  };

  const typeBadge = (type) => {
    if (type === 'video') return { label: 'VIDEO', cls: 'bg-rose-50 text-rose-700', Icon: Film };
    if (type === 'pdf') return { label: 'PDF / FILE', cls: 'bg-amber-50 text-amber-700', Icon: FileText };
    if (type === 'note') return { label: 'NOTE', cls: 'bg-emerald-50 text-emerald-700', Icon: StickyNote };
    return { label: 'LINK', cls: 'bg-sky-50 text-sky-700', Icon: Link2 };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Courses & Learning Resources</h2>
          <p className="text-sm text-slate-500">
            Manage courses, enrollments, video lectures, PDF notes, and study materials.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {user.role === 'student' && (
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="all">All Available Courses</option>
              <option value="enrolled">My Enrolled Courses</option>
            </select>
          )}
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
            const canManage =
              user.role === 'admin' ||
              (user.role === 'faculty' && course.faculty?._id === user._id);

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
                      {course.students?.length || 0} enrolled • {course.materials?.length || 0} resources
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => {
                      setSelectedCourse(course);
                      setActiveVideo(null);
                      setActiveNote(null);
                    }}
                    className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Videos, PDFs & Notes
                  </button>

                  <div className="flex items-center gap-1.5">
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
                    {canManage && (
                      <button
                        onClick={() =>
                          setEditingCourse({
                            ...course,
                            facultyId: course.faculty?._id || ''
                          })
                        }
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                        title="Edit Course"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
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
              </div>
            );
          })}
        </div>
      )}

      {editingCourse && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdateCourse}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Edit Course ({editingCourse.code})</h3>
            <input
              required
              value={editingCourse.title}
              onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              required
              rows={3}
              value={editingCourse.description}
              onChange={(e) => setEditingCourse({ ...editingCourse, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                value={editingCourse.semester}
                onChange={(e) => setEditingCourse({ ...editingCourse, semester: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="number"
                min={1}
                max={10}
                value={editingCourse.credits}
                onChange={(e) =>
                  setEditingCourse({ ...editingCourse, credits: Number(e.target.value) })
                }
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            {user.role === 'admin' && (
              <select
                value={editingCourse.facultyId}
                onChange={(e) => setEditingCourse({ ...editingCourse, facultyId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">Unassigned</option>
                {facultyList.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.name} ({f.department})
                  </option>
                ))}
              </select>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedCourse && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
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
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            {activeVideo && (
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 p-3 space-y-2">
                <div className="flex items-center justify-between text-white text-xs px-1">
                  <span className="font-semibold">{activeVideo.title}</span>
                  <button
                    onClick={() => setActiveVideo(null)}
                    className="text-slate-300 hover:text-white"
                  >
                    Close Player
                  </button>
                </div>
                {getYoutubeEmbedUrl(activeVideo.resourceUrl) ? (
                  <iframe
                    className="w-full aspect-video rounded-xl"
                    src={getYoutubeEmbedUrl(activeVideo.resourceUrl)}
                    title={activeVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : activeVideo.filePath ? (
                  <video controls className="w-full rounded-xl max-h-80" src={activeVideo.filePath} />
                ) : (
                  <a
                    href={activeVideo.resourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-center py-6 text-indigo-300 underline text-sm"
                  >
                    Open Video Resource in New Tab
                  </a>
                )}
              </div>
            )}

            {activeNote && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm text-emerald-900">{activeNote.title}</h4>
                  <button
                    onClick={() => setActiveNote(null)}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Hide Note
                  </button>
                </div>
                <pre className="whitespace-pre-wrap text-xs text-slate-800 font-sans">
                  {activeNote.content}
                </pre>
              </div>
            )}

            <div className="space-y-3">
              <h4 className="font-semibold text-sm text-slate-800">
                Videos, PDFs, Notes & Links ({selectedCourse.materials?.length || 0})
              </h4>
              {selectedCourse.materials?.length === 0 ? (
                <p className="text-xs text-slate-500">No learning resources posted yet.</p>
              ) : (
                <ul className="space-y-2.5">
                  {selectedCourse.materials.map((m) => {
                    const { label, cls, Icon } = typeBadge(m.materialType);
                    const fileOrUrl = m.filePath || m.resourceUrl;
                    return (
                      <li
                        key={m._id}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${cls}`}
                            >
                              <Icon className="w-3 h-3" /> {label}
                            </span>
                            <p className="text-sm font-semibold text-slate-800">{m.title}</p>
                          </div>
                          {m.description && <p className="text-xs text-slate-500">{m.description}</p>}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {m.materialType === 'video' && (
                            <button
                              type="button"
                              onClick={() => setActiveVideo(m)}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                            >
                              Watch Video
                            </button>
                          )}
                          {m.materialType === 'note' && m.content && (
                            <button
                              type="button"
                              onClick={() => setActiveNote(m)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                              Read Note
                            </button>
                          )}
                          {fileOrUrl && (
                            <a
                              href={fileOrUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-indigo-600"
                            >
                              {m.filePath ? 'Open File' : 'Open Link'}
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {(user.role === 'admin' ||
                            (user.role === 'faculty' &&
                              selectedCourse.faculty?._id === user._id)) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteMaterial(m._id)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                              title="Remove Resource"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {(user.role === 'admin' ||
                (user.role === 'faculty' && selectedCourse.faculty?._id === user._id)) && (
                <form
                  onSubmit={handleAddMaterial}
                  className="pt-4 mt-4 space-y-3 border-t border-slate-200"
                >
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Add Video, PDF, Study Note, or Link
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <select
                      value={materialForm.materialType}
                      onChange={(e) =>
                        setMaterialForm({ ...materialForm, materialType: e.target.value })
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-semibold"
                    >
                      <option value="video">Video Lecture</option>
                      <option value="pdf">PDF / Slide / Document</option>
                      <option value="note">Study Note</option>
                      <option value="link">Reference Link</option>
                    </select>
                    <input
                      required
                      placeholder="Resource Title"
                      value={materialForm.title}
                      onChange={(e) => setMaterialForm({ ...materialForm, title: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-xs sm:col-span-2"
                    />
                  </div>
                  <input
                    placeholder="Short description (optional)"
                    value={materialForm.description}
                    onChange={(e) =>
                      setMaterialForm({ ...materialForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />

                  {materialForm.materialType === 'note' ? (
                    <textarea
                      required
                      rows={3}
                      placeholder="Write lecture notes or key formulas..."
                      value={materialForm.content}
                      onChange={(e) =>
                        setMaterialForm({ ...materialForm, content: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
                      <input
                        placeholder={
                          materialForm.materialType === 'video'
                            ? 'YouTube or Video URL (https://...)'
                            : 'Resource URL (optional if uploading file)'
                        }
                        value={materialForm.resourceUrl}
                        onChange={(e) =>
                          setMaterialForm({ ...materialForm, resourceUrl: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                      <input
                        type="file"
                        onChange={(e) => setMaterialFile(e.target.files?.[0] || null)}
                        className="text-xs text-slate-600"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={savingMaterial}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {savingMaterial ? 'Uploading...' : 'Add Resource'}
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
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                  >
                    {s.name} {s.enrollmentId ? `(${s.enrollmentId})` : ''}
                    {user.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleUnenroll(selectedCourse._id, s._id)}
                        className="text-slate-400 hover:text-rose-600"
                        title="Remove Student"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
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
