import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import API from '../api/axios.js';

const TeacherDashboard = () => {
  const getLocalDateString = (date) => {
    if (!date) return '';
    if (typeof date === 'string' && date.includes('T')) {
      return date.split('T')[0];
    }
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const { user, logout } = useAuth();
  const [data, setData] = useState([]); 
  const [selectedAssignment, setSelectedAssignment] = useState(null); 
  const [date, setDate] = useState(getLocalDateString(new Date()));
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [stats, setStats] = useState({ batchCount: 0, attendanceCount: 0 });
  const [assignmentSchedules, setAssignmentSchedules] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeSch, setActiveSch] = useState(null);

  // Study Material State
  const [materials, setMaterials] = useState([]);
  const [materialTitle, setMaterialTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('Attendance'); // 'Attendance' or 'Materials'

  useEffect(() => {
    fetchAssignments();
    fetchStats();
    fetchMaterials();
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const fetchMaterials = async () => {
    try {
      const res = await API.get('/materials/teacher');
      setMaterials(res.data || []);
    } catch (err) { console.error('Error fetching materials:', err); }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!selectedAssignment || !selectedFile || !materialTitle) {
      return alert('Please select a class, pick a PDF file, and enter a title.');
    }
    setUploadLoading(true);
    const formData = new FormData();
    formData.append('title', materialTitle);
    formData.append('subjectId', selectedAssignment.subjectId);
    formData.append('batchId', selectedAssignment.batchId);
    formData.append('file', selectedFile);

    try {
      await API.post('/materials/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setMaterialTitle('');
      setSelectedFile(null);
      fetchMaterials();
      alert('Material uploaded successfully!');
    } catch (err) { alert(err.response?.data?.message || 'Error uploading file.'); }
    finally { setUploadLoading(false); }
  };

  const handleDeleteMaterial = async (id) => {
    if (!window.confirm('Delete this material?')) return;
    try {
      await API.delete(`/materials/${id}`);
      fetchMaterials();
    } catch (err) { alert('Error deleting material'); }
  };

  const fetchStats = async () => {
    try {
      const res = await API.get('/teacher/dashboard');
      setStats(res.data || { batchCount: 0, attendanceCount: 0 });
    } catch (err) { console.error(err); }
  };

  const fetchScheduleForAssignment = async (batchId, subjectId) => {
    try {
      const res = await API.get(`/admin/schedule/${batchId}`);
      const filtered = (res.data || []).filter(s => s.subject?._id === subjectId);
      setAssignmentSchedules(filtered);
    } catch (err) { console.error('Error fetching schedules:', err); }
  };

  const fetchAttendance = async () => {
    if (!selectedAssignment || !activeSch) return;
    try {
      const fetchType = selectedAssignment.type;
      const fetchGroup = selectedAssignment.type === 'Theory' ? 'All' : selectedAssignment.selectedGroup;
      const res = await API.get(`/teacher/attendance/fetch?date=${date}&subjectId=${selectedAssignment.subjectId}&batchId=${selectedAssignment.batchId}&type=${fetchType}&group=${fetchGroup}&startTime=${activeSch.startTime}`);
      
      const fetchedAttendance = {};
      filteredStudents.forEach(s => fetchedAttendance[s._id] = 'Present');
      (res.data || []).forEach(record => { 
        if (fetchedAttendance.hasOwnProperty(record.student)) {
          fetchedAttendance[record.student] = record.status; 
        }
      });
      setAttendance(fetchedAttendance);
    } catch (err) { console.error('Error fetching attendance:', err); }
  };

  useEffect(() => {
    if (selectedAssignment && date) {
      fetchScheduleForAssignment(selectedAssignment.batchId, selectedAssignment.subjectId);
    }
  }, [selectedAssignment?.subjectId, selectedAssignment?.batchId, date]);

  useEffect(() => {
    if (!date || !selectedAssignment || assignmentSchedules.length === 0) {
      setActiveSch(null);
      return;
    }
    
    const now = new Date();
    const todayStr = getLocalDateString(now);
    if (date !== todayStr) {
      setActiveSch(null);
      return;
    }

    const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const found = assignmentSchedules.find(s => {
      const schDateStr = getLocalDateString(s.date);
      if (schDateStr !== date) return false;
      const isTimeMatch = currentTimeStr >= s.startTime && currentTimeStr <= s.endTime;
      if (!isTimeMatch) return false;
      // If student is in a specific group, and session is for that group, or session is for All
      return (selectedAssignment.type === 'Both' || s.type === selectedAssignment.type || s.type === 'Both');
    });
    setActiveSch(found || null);
  }, [assignmentSchedules, date, selectedAssignment?.type, currentTime]);

  const filteredStudents = (selectedAssignment?.type === 'Practical' && selectedAssignment?.selectedGroup !== 'All')
    ? (selectedAssignment.students || []).filter(s => {
        const group = selectedAssignment.groups?.find(g => g.name === selectedAssignment.selectedGroup);
        return group?.students?.some(gs => (gs._id || gs) === s._id);
      })
    : selectedAssignment?.students || [];

  useEffect(() => {
    if (selectedAssignment && activeSch) {
      fetchAttendance();
    }
  }, [selectedAssignment?.selectedGroup, selectedAssignment?.type, activeSch, date]);

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const response = await API.get('/teacher/assignments');
      setData(response.data || []);
    } catch (error) { console.error('Error fetching assignments:', error); }
    finally { setLoading(false); }
  };

  const selectAsgn = (batch, asgn) => {
    setSelectedAssignment({
      batchId: batch._id,
      batchName: batch.name,
      subjectId: asgn.subject?._id,
      subjectName: asgn.subject?.name,
      students: batch.students || [],
      groups: batch.groups || [],
      type: asgn.type === 'Both' ? 'Theory' : asgn.type,
      selectedGroup: 'All',
      originalType: asgn.type
    });
    setActiveSch(null);
    setMessage('');
  };

  const handleStatusChange = (studentId, status) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAssignment || !activeSch) return;
    setLoading(true);
    setMessage('');
    try {
      const records = Object.entries(attendance).map(([studentId, status]) => ({ studentId, status }));
      await API.post('/teacher/attendance', { 
        date, 
        subjectId: selectedAssignment.subjectId, 
        batchId: selectedAssignment.batchId,
        type: selectedAssignment.type,
        group: selectedAssignment.type === 'Theory' ? 'All' : selectedAssignment.selectedGroup,
        startTime: activeSch.startTime,
        records 
      });
      setMessage('Attendance submitted successfully!');
      fetchStats();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) { alert('Failed to submit attendance'); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl p-8 mb-8 flex flex-col md:flex-row justify-between items-center border-b-4 border-blue-600">
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tighter uppercase">Faculty Dashboard</h1>
            <p className="text-blue-600 font-bold italic">Professor {user?.name}</p>
          </div>
          <div className="flex gap-8 items-center">
            <div className="text-center border-r pr-8 border-slate-100">
              <span className="block text-2xl font-black text-slate-800">{stats.batchCount}</span>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Batches</span>
            </div>
            <button onClick={logout} className="bg-rose-500 text-white font-black py-2 px-8 rounded-full text-xs uppercase tracking-widest shadow-lg hover:bg-rose-600 transition-all">Logout</button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">Assignments</h2>
            {data.length === 0 ? (
               <div className="p-8 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest leading-relaxed">No classes assigned</p>
               </div>
            ) : (
              data.map(batch => (
                <div key={batch._id} className="space-y-1">
                  <p className="text-[10px] font-black text-blue-600 px-2 uppercase">{batch.name}</p>
                  {batch.myAssignments?.map((asgn, idx) => (
                    <button 
                      key={idx} 
                      onClick={() => selectAsgn(batch, asgn)} 
                      className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${selectedAssignment?.subjectId === asgn.subject?._id && selectedAssignment?.batchId === batch._id && selectedAssignment?.originalType === asgn.type ? 'border-blue-500 bg-blue-50' : 'border-transparent bg-white hover:bg-slate-50'}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-black text-slate-800 text-sm truncate">{asgn.subject?.name}</div>
                        <span className={`text-[7px] font-black px-2 py-0.5 rounded-full uppercase ${asgn.type === 'Practical' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>{asgn.type}</span>
                      </div>
                    </button>
                  ))}
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-3">
            {selectedAssignment ? (
              <div className="space-y-6">
                <div className="flex gap-1 bg-slate-200/50 p-1.5 rounded-2xl w-fit shadow-sm">
                   {['Attendance', 'Materials'].map(t => (
                     <button key={t} onClick={() => setActiveTab(t)} className={`px-8 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === t ? 'bg-white text-blue-600 shadow-md' : 'text-slate-500 hover:bg-white/30'}`}>{t}</button>
                   ))}
                </div>

                {activeTab === 'Attendance' ? (
                  <div className="bg-white rounded-3xl shadow-xl overflow-hidden border animate-in fade-in duration-500">
                    <div className="bg-blue-600 p-8 text-white relative">
                      <h3 className="text-3xl font-black tracking-tighter uppercase">{selectedAssignment.batchName}</h3>
                      <p className="text-blue-100 font-bold uppercase text-xs tracking-widest mb-6">{selectedAssignment.subjectName}</p>
                      <div className="flex gap-2 relative z-10">
                        {['Theory', 'Practical'].map((t) => {
                          const canSelect = selectedAssignment.originalType === 'Both' || selectedAssignment.originalType === t;
                          return (
                            <button key={t} type="button" disabled={!canSelect} onClick={() => setSelectedAssignment(prev => ({ ...prev, type: t, selectedGroup: 'All' }))}
                              className={`px-6 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${selectedAssignment.type === t ? 'bg-white text-blue-600 shadow-lg scale-105' : canSelect ? 'bg-blue-500/50 text-blue-100 hover:bg-blue-400/50' : 'bg-blue-900/20 text-blue-400/50 cursor-not-allowed'}`}
                            > {t} </button>
                          );
                        })}
                      </div>
                      {selectedAssignment.type === 'Practical' && (
                        <div className="mt-6 space-y-2 relative z-10 animate-in slide-in-from-top-2">
                           <p className="text-[9px] font-black text-blue-200 uppercase tracking-widest ml-1">Target Group</p>
                           <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                              <button type="button" onClick={() => setSelectedAssignment(prev => ({ ...prev, selectedGroup: 'All' }))}
                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border-2 transition-all whitespace-nowrap ${selectedAssignment.selectedGroup === 'All' ? 'bg-white text-blue-600 border-white shadow-md' : 'border-blue-400 text-blue-100 hover:bg-blue-500'}`}
                              > Whole Batch </button>
                              {(selectedAssignment.groups || []).map(g => (
                                <button key={g.name} type="button" onClick={() => setSelectedAssignment(prev => ({ ...prev, selectedGroup: g.name }))}
                                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border-2 transition-all whitespace-nowrap ${selectedAssignment.selectedGroup === g.name ? 'bg-white text-blue-600 border-white shadow-md' : 'border-blue-400 text-blue-100 hover:bg-blue-500'}`}
                                > {g.name} </button>
                              ))}
                           </div>
                        </div>
                      )}
                    </div>
                    
                    <form onSubmit={handleSubmit} className="p-8">
                      <div className="mb-8">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2"><span>⏰</span> Today's Slots</h4>
                        <div className="flex flex-wrap gap-2">
                          {assignmentSchedules
                            .filter(s => getLocalDateString(s.date) === date && (s.group === 'All' || s.group === selectedAssignment.selectedGroup))
                            .sort((a, b) => a.startTime.localeCompare(b.startTime))
                            .map((s, idx) => (
                              <div key={idx} className={`px-4 py-2 rounded-xl border-2 transition-all flex items-center gap-3 ${activeSch?._id === s._id ? 'bg-emerald-50 border-emerald-500 shadow-md' : 'bg-white border-slate-100'}`}>
                                <span className={`text-[10px] font-black uppercase ${activeSch?._id === s._id ? 'text-emerald-600' : 'text-slate-400'}`}>{s.type}</span>
                                <div className="h-4 w-[2px] bg-slate-100"></div>
                                <span className={`font-black text-xs ${activeSch?._id === s._id ? 'text-emerald-700' : 'text-slate-700'}`}>{s.startTime} - {s.endTime}</span>
                              </div>
                            ))}
                        </div>
                      </div>

                      {activeSch ? (
                        <div className="mb-8 p-5 bg-emerald-50 border-2 border-emerald-100 rounded-2xl flex items-center justify-between shadow-sm animate-in zoom-in-95">
                           <div className="flex items-center gap-3">
                              <span className="relative flex h-3 w-3"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span></span>
                              <span className="text-emerald-700 font-black text-xs uppercase tracking-widest">Live Session: {activeSch.type} ({activeSch.startTime} - {activeSch.endTime})</span>
                           </div>
                        </div>
                      ) : (
                        <div className="mb-8 p-5 bg-rose-50 border-2 border-rose-100 rounded-2xl text-rose-700 font-bold text-center text-xs uppercase tracking-widest"> ⚠️ No active session found for current time. </div>
                      )}

                      <div className="mb-8 flex items-center gap-4">
                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Attendance Date:</label>
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="p-3 bg-slate-50 border rounded-xl font-bold text-sm outline-none focus:border-blue-500 shadow-inner" required />
                      </div>

                      <div className="border rounded-2xl overflow-hidden mb-8 shadow-sm">
                        <table className="w-full text-left">
                          <thead className="bg-slate-50 border-b">
                            <tr><th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase">Student</th><th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase text-center">Status</th></tr>
                          </thead>
                          <tbody>
                            {filteredStudents.map(student => (
                              <tr key={student._id} className="border-b hover:bg-slate-50/50 transition-all">
                                <td className="px-6 py-4"><div className="font-black text-slate-700 text-sm">{student.name}</div><div className="text-[10px] font-bold text-slate-400">{student.email}</div></td>
                                <td className="px-6 py-4">
                                  <div className="flex justify-center gap-4">
                                    <button type="button" onClick={() => handleStatusChange(student._id, 'Present')} className={`w-10 h-10 rounded-xl font-black text-xs transition-all ${attendance[student._id] === 'Present' ? 'bg-emerald-500 text-white shadow-lg scale-110' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>P</button>
                                    <button type="button" onClick={() => handleStatusChange(student._id, 'Absent')} className={`w-10 h-10 rounded-xl font-black text-xs transition-all ${attendance[student._id] === 'Absent' ? 'bg-rose-500 text-white shadow-lg scale-110' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>A</button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex flex-col items-center gap-4">
                        <button type="submit" disabled={loading || !selectedAssignment || !activeSch} className="bg-blue-600 text-white font-black py-4 px-16 rounded-2xl shadow-xl hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none uppercase tracking-widest text-xs transition-all active:scale-95"> {loading ? 'Processing...' : !activeSch ? 'Class Not In Session' : 'Submit Attendance'} </button>
                        {message && <p className="font-black text-emerald-600 text-sm animate-bounce">{message}</p>}
                      </div>
                    </form>
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl shadow-xl overflow-hidden border animate-in fade-in duration-500">
                    <div className="bg-indigo-600 p-8 text-white">
                      <h3 className="text-3xl font-black tracking-tighter uppercase">{selectedAssignment.batchName}</h3>
                      <p className="text-indigo-100 font-bold uppercase text-xs tracking-widest">{selectedAssignment.subjectName} — Materials</p>
                    </div>
                    <div className="p-8 space-y-12">
                      <div className="bg-slate-50 p-8 rounded-3xl border-2 border-dashed border-slate-200 shadow-inner">
                        <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-6">Upload Study Material (PDF)</h4>
                        <form onSubmit={handleFileUpload} className="space-y-4">
                          <input value={materialTitle} onChange={e => setMaterialTitle(e.target.value)} placeholder="MATERIAL TITLE (e.g. Chapter 1 Notes)" className="w-full p-4 bg-white border rounded-2xl text-xs font-black outline-none focus:border-indigo-500 shadow-sm" required />
                          <div className="flex items-center gap-4">
                            <input type="file" accept=".pdf" onChange={e => setSelectedFile(e.target.files[0])} className="w-full p-3 bg-white border rounded-2xl text-[10px] font-bold" required />
                            <button type="submit" disabled={uploadLoading} className="bg-indigo-600 text-white font-black px-10 py-4 rounded-2xl text-[10px] uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg disabled:bg-slate-300 active:scale-95"> {uploadLoading ? 'Uploading...' : 'Upload PDF'} </button>
                          </div>
                        </form>
                      </div>
                      <div className="space-y-6">
                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 px-2"> <span>📚</span> Material Library </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {materials.filter(m => m.subject?._id === selectedAssignment.subjectId && m.batch?._id === selectedAssignment.batchId).map(m => (
                              <div key={m._id} className="p-6 bg-white border-2 border-slate-100 rounded-[2rem] flex justify-between items-center group hover:border-indigo-500 transition-all shadow-sm">
                                <div className="flex items-center gap-4">
                                  <div className="w-12 h-12 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center text-xl font-bold border border-rose-100 shadow-inner">PDF</div>
                                  <div>
                                    <p className="font-black text-slate-800 text-sm uppercase leading-tight">{m.title}</p>
                                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">{new Date(m.createdAt).toLocaleDateString()}</p>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                   <a href={`http://localhost:5000/${m.fileUrl}`} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center text-xs hover:bg-blue-600 hover:text-white transition-all shadow-sm">󰇘</a>
                                   <button onClick={() => handleDeleteMaterial(m._id)} className="w-8 h-8 rounded-full bg-rose-50 text-rose-300 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100 flex items-center justify-center text-sm border border-rose-100">✕</button>
                                </div>
                              </div>
                          ))}
                          {materials.filter(m => m.subject?._id === selectedAssignment.subjectId && m.batch?._id === selectedAssignment.batchId).length === 0 && (
                            <div className="col-span-full py-20 text-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-200"> <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em]">No files uploaded</p> </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-[3rem] h-[500px] border-2 border-dashed flex flex-col items-center justify-center text-slate-300 grayscale opacity-40">
                <div className="text-8xl mb-4">󰔚</div>
                <p className="font-black text-sm uppercase tracking-widest">Select a class to begin</p>
              </div>
            )}
          </div>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
      `}} />
    </div>
  );
};

export default TeacherDashboard;