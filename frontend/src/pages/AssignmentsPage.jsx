import { useCallback, useEffect, useState } from 'react';
import { CheckCircle, Clock, FileUp, Plus } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AssignmentsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [assignments, setAssignments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [newAssign, setNewAssign] = useState({
    courseId: '',
    title: '',
    description: '',
    deadline: '',
    maxMarks: 100
  });

  const [submitTarget, setSubmitTarget] = useState(null);
  const [textResponse, setTextResponse] = useState('');
  const [file, setFile] = useState(null);

  const [reviewData, setReviewData] = useState(null);
  const [evalForm, setEvalForm] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [assignRes, courseRes] = await Promise.all([
        api.get('/assignments'),
        api.get('/courses')
      ]);
      setAssignments(assignRes.data.assignments || []);
      setCourses(courseRes.data.courses || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/assignments', newAssign);
      toast.success('Assignment created');
      setShowCreate(false);
      setNewAssign({ courseId: '', title: '', description: '', deadline: '', maxMarks: 100 });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create assignment');
    }
  };

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    if (!submitTarget) return;
    try {
      const formData = new FormData();
      formData.append('textResponse', textResponse);
      if (file) formData.append('file', file);

      await api.post(`/assignments/${submitTarget._id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Assignment submitted successfully');
      setSubmitTarget(null);
      setTextResponse('');
      setFile(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    }
  };

  const openSubmissions = async (assignment) => {
    try {
      const res = await api.get(`/assignments/${assignment._id}/submissions`);
      setReviewData(res.data);
      const initialEval = {};
      for (const s of res.data.submissions || []) {
        initialEval[s._id] = { marks: s.marks ?? '', feedback: s.feedback || '' };
      }
      setEvalForm(initialEval);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load submissions');
    }
  };

  const handleEvaluate = async (submissionId) => {
    const payload = evalForm[submissionId];
    try {
      await api.put(`/assignments/submissions/${submissionId}/evaluate`, {
        marks: Number(payload.marks),
        feedback: payload.feedback
      });
      toast.success('Submission evaluated');
      openSubmissions(reviewData.assignment);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Evaluation failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Assignments</h2>
          <p className="text-sm text-slate-500">
            {user.role === 'student'
              ? 'Submit work before deadlines and inspect faculty feedback.'
              : 'Create coursework and evaluate student submissions.'}
          </p>
        </div>
        {(user.role === 'faculty' || user.role === 'admin') && (
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> New Assignment
          </button>
        )}
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
        >
          <h3 className="font-semibold text-slate-800">Create Assignment</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <select
              required
              value={newAssign.courseId}
              onChange={(e) => setNewAssign({ ...newAssign, courseId: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Select Course...</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.code} - {c.title}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Assignment Title"
              value={newAssign.title}
              onChange={(e) => setNewAssign({ ...newAssign, title: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <textarea
            required
            rows={2}
            placeholder="Instructions & rubric..."
            value={newAssign.description}
            onChange={(e) => setNewAssign({ ...newAssign, description: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Deadline</label>
              <input
                type="datetime-local"
                required
                value={newAssign.deadline}
                onChange={(e) => setNewAssign({ ...newAssign, deadline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Maximum Marks</label>
              <input
                type="number"
                min={1}
                required
                value={newAssign.maxMarks}
                onChange={(e) => setNewAssign({ ...newAssign, maxMarks: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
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
              Publish Assignment
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading assignments...</p>
      ) : assignments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No assignments available yet.
        </div>
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => {
            const sub = a.mySubmission;
            const isPastDue = new Date() > new Date(a.deadline);
            return (
              <div
                key={a._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                      {a.course?.code}
                    </span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Due {new Date(a.deadline).toLocaleString()}
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      Max Marks: {a.maxMarks}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900">{a.title}</h3>
                  <p className="text-xs text-slate-600">{a.description}</p>

                  {user.role === 'student' && sub && (
                    <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                        Status: {sub.status.toUpperCase()}
                        {sub.status === 'evaluated' && ` — Score: ${sub.marks}/${a.maxMarks}`}
                      </p>
                      {sub.feedback && <p className="text-slate-600">Feedback: {sub.feedback}</p>}
                    </div>
                  )}
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  {user.role === 'student' && (
                    <button
                      disabled={isPastDue || sub?.status === 'evaluated'}
                      onClick={() => {
                        setSubmitTarget(a);
                        setTextResponse(sub?.textResponse || '');
                      }}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      <FileUp className="w-4 h-4" />
                      {sub ? (sub.status === 'evaluated' ? 'Graded' : 'Update Submission') : 'Submit'}
                    </button>
                  )}

                  {(user.role === 'faculty' || user.role === 'admin') && (
                    <button
                      onClick={() => openSubmissions(a)}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                    >
                      Submissions ({a.submissionStats?.total || 0})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {submitTarget && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleStudentSubmit}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Submit: {submitTarget.title}</h3>
            <textarea
              rows={4}
              placeholder="Write your answer or notes..."
              value={textResponse}
              onChange={(e) => setTextResponse(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Attach File (PDF, DOCX, TXT, ZIP, Image - max 5MB)
              </label>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-600"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSubmitTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                Submit Work
              </button>
            </div>
          </form>
        </div>
      )}

      {reviewData && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Submissions: {reviewData.assignment.title} (Max {reviewData.assignment.maxMarks})
              </h3>
              <button
                onClick={() => setReviewData(null)}
                className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-semibold"
              >
                Close
              </button>
            </div>

            {reviewData.submissions.length === 0 ? (
              <p className="text-sm text-slate-500">No submissions received yet.</p>
            ) : (
              <div className="space-y-4">
                {reviewData.submissions.map((s) => (
                  <div key={s._id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-slate-900">
                          {s.student?.name} ({s.student?.enrollmentId || s.student?.email})
                        </p>
                        <p className="text-xs text-slate-500">
                          Submitted {new Date(s.submittedAt).toLocaleString()}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          s.status === 'evaluated'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>

                    {s.textResponse && (
                      <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">
                        {s.textResponse}
                      </p>
                    )}

                    {s.filePath && (
                      <a
                        href={s.filePath}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        Download Attachment: {s.fileOriginalName}
                      </a>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                      <input
                        type="number"
                        min={0}
                        max={reviewData.assignment.maxMarks}
                        placeholder="Marks"
                        value={evalForm[s._id]?.marks ?? ''}
                        onChange={(e) =>
                          setEvalForm({
                            ...evalForm,
                            [s._id]: { ...evalForm[s._id], marks: e.target.value }
                          })
                        }
                        className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                      />
                      <input
                        placeholder="Feedback"
                        value={evalForm[s._id]?.feedback ?? ''}
                        onChange={(e) =>
                          setEvalForm({
                            ...evalForm,
                            [s._id]: { ...evalForm[s._id], feedback: e.target.value }
                          })
                        }
                        className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white sm:col-span-2"
                      />
                    </div>
                    <button
                      onClick={() => handleEvaluate(s._id)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      Save Evaluation
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
