import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import API from '../api/axios.js';

const StudentDashboard = () => {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [viewType, setViewType] = useState('Theory'); // 'Theory' or 'Practical'
  const [materials, setMaterials] = useState([]);
  const [dashboardTab, setDashboardTab] = useState('My Courses'); // 'My Courses' or 'Timeline'
  
  const [availableBatches, setAvailableBatches] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [batchError, setBatchError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Fetch materials whenever selectedSubject changes
  useEffect(() => {
    if (selectedSubject && data?._id) {
      fetchMaterials();
    }
  }, [selectedSubject?.subjectId, data?._id]);

  const fetchMaterials = async () => {
    try {
      const res = await API.get(`/materials/student?batchId=${data._id}`);
      setMaterials(res.data.filter(m => m.subject?._id === selectedSubject.subjectId));
    } catch (err) { console.error('Error fetching materials:', err); }
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const response = await API.get('/student/attendance');
      setData(response.data);
      if (response.data.subjects?.length > 0) {
        const firstSub = response.data.subjects[0];
        setSelectedSubject(firstSub);
        setViewType(firstSub.supportedTypes?.[0] || 'Theory');
      }
    } catch (error) {
      if (error.response?.status === 404) {
        fetchAvailableBatches();
      }
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableBatches = async () => {
    try {
      const response = await API.get('/student/batches');
      setAvailableBatches(response.data || []);
    } catch (error) {
      console.error('Error fetching batches:', error);
    }
  };

  const handleJoinBatch = async () => {
    if (!selectedBatchId) return;
    try {
      await API.post('/student/choose-batch', { batchId: selectedBatchId });
      fetchDashboardData();
    } catch (error) {
      setBatchError(error.response?.data?.message || 'Failed to join batch');
    }
  };

  const calculatePercentage = (present, total) => {
    return total > 0 ? ((present / total) * 100).toFixed(1) : '0.0';
  };

  // Combine all schedules for Timeline view
  const allSchedules = data?.subjects?.reduce((acc, sub) => {
    const theory = (sub.theory?.schedule || []).map(s => ({ ...s, subjectName: sub.name, code: sub.code }));
    const practical = (sub.practical?.schedule || []).map(s => ({ ...s, subjectName: sub.name, code: sub.code }));
    return [...acc, ...theory, ...practical];
  }, [])?.sort((a, b) => new Date(a.date) - new Date(b.date)) || [];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 font-sans text-slate-800">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl p-8 mb-8 flex flex-col md:flex-row justify-between items-center border-b-4 border-blue-600 animate-in fade-in duration-500">
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tighter uppercase">Student Portal</h1>
            <div className="flex items-center gap-3 mt-1">
              <p className="text-blue-600 font-bold italic">Welcome, {user?.name}</p>
              {data?.batchName && <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{data.batchName}</span>}
              {data?.studentGroup && data.studentGroup !== 'All' && (
                <span className="px-3 py-1 bg-amber-100 text-amber-600 rounded-lg text-[9px] uppercase font-black tracking-widest border border-amber-200">
                  {data.studentGroup}
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-4 mt-6 md:mt-0">
             <div className="flex gap-1 bg-slate-100 p-1 rounded-2xl">
                {['My Courses', 'Timeline'].map(t => (
                  <button key={t} onClick={() => setDashboardTab(t)} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${dashboardTab === t ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}>{t}</button>
                ))}
             </div>
             <button onClick={logout} className="bg-rose-500 text-white font-black py-2 px-8 rounded-full text-[10px] uppercase tracking-widest shadow-lg hover:bg-rose-600 transition-all">Logout</button>
          </div>
        </div>

        {!data ? (
          <div className="bg-white rounded-3xl shadow-xl p-12 text-center border-2 border-dashed border-slate-200 animate-in zoom-in-95 duration-500">
            <div className="text-7xl mb-6">🎒</div>
            <h2 className="text-2xl font-black text-slate-800 mb-4 tracking-tight uppercase">Join Your Batch</h2>
            <p className="text-slate-400 font-bold mb-8 max-w-md mx-auto">Please select your assigned batch to access your curriculum.</p>
            {batchError && <div className="p-4 mb-6 text-xs font-black text-rose-600 bg-rose-50 rounded-2xl uppercase tracking-widest border border-rose-100">{batchError}</div>}
            <div className="flex flex-col md:flex-row gap-4 max-w-xl mx-auto">
              <select 
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="flex-grow p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-slate-700 outline-none focus:border-blue-500 transition-all"
              >
                <option value="">-- CHOOSE BATCH --</option>
                {availableBatches.map(batch => (
                  <option key={batch._id} value={batch._id}>{batch.name}</option>
                ))}
              </select>
              <button 
                onClick={handleJoinBatch}
                disabled={!selectedBatchId}
                className="bg-blue-600 text-white font-black py-4 px-12 rounded-2xl shadow-xl hover:bg-blue-700 disabled:bg-slate-200 transition-all uppercase tracking-widest text-[10px]"
              >
                Enroll Now
              </button>
            </div>
          </div>
        ) : (
          dashboardTab === 'My Courses' ? (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Subject List */}
              <div className="lg:col-span-1 space-y-4">
                <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">Academic Modules</h2>
                {data.subjects.map(sub => (
                  <button 
                    key={sub.subjectId} 
                    onClick={() => {
                      setSelectedSubject(sub);
                      setViewType(sub.supportedTypes?.[0] || 'Theory');
                    }}
                    className={`w-full text-left p-5 rounded-[2rem] border-2 transition-all group ${selectedSubject?.subjectId === sub.subjectId ? 'border-blue-500 bg-white shadow-xl shadow-blue-500/5' : 'border-transparent bg-white hover:bg-slate-50 shadow-sm'}`}
                  >
                    <div className="font-black text-slate-800 text-sm uppercase tracking-tight leading-none group-hover:text-blue-600">{sub.name}</div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase mt-2 tracking-widest">{sub.code}</div>
                    <div className="mt-4 flex gap-1">
                      {sub.supportedTypes?.map(t => (
                        <span key={t} className={`text-[7px] font-black px-2 py-0.5 rounded-full uppercase ${t === 'Practical' ? 'bg-amber-100 text-amber-600 border border-amber-200' : 'bg-blue-50 text-blue-600 border border-blue-100'}`}>{t}</span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>

              {/* Subject Detail View */}
              <div className="lg:col-span-3">
                {selectedSubject ? (
                  <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                    <div className="bg-white rounded-[2.5rem] shadow-xl overflow-hidden border">
                      <div className="bg-blue-600 p-10 text-white relative">
                        <div className="absolute top-0 right-0 p-10 opacity-10 font-black text-8xl uppercase tracking-tighter">{selectedSubject.name.charAt(0)}</div>
                        <div className="relative z-10 flex justify-between items-start">
                          <div>
                            <h3 className="text-4xl font-black tracking-tighter uppercase leading-none">{selectedSubject.name}</h3>
                            <p className="text-blue-100 font-bold uppercase text-[10px] tracking-[0.3em] mt-3">{selectedSubject.code}</p>
                          </div>
                          <div className="text-right">
                            <div className="text-5xl font-black tracking-tighter leading-none">
                              {calculatePercentage(
                                selectedSubject[viewType.toLowerCase()]?.stats.present,
                                selectedSubject[viewType.toLowerCase()]?.stats.total
                              )}%
                            </div>
                            <div className="text-[10px] font-black text-blue-200 uppercase tracking-[0.3em] mt-2">Cumulative Score</div>
                          </div>
                        </div>

                        {/* View Type Selector */}
                        <div className="mt-10 flex gap-2 relative z-10">
                          {selectedSubject.supportedTypes?.map(t => (
                            <button
                              key={t}
                              onClick={() => setViewType(t)}
                              className={`px-8 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${viewType === t ? 'bg-white text-blue-600 shadow-xl scale-105' : 'bg-blue-500/50 text-blue-100 hover:bg-blue-400'}`}
                            >
                              {t} Routine
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="p-10 space-y-12">
                        <div className="grid grid-cols-3 gap-6">
                          <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 text-center shadow-sm">
                            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Classes</div>
                            <div className="text-3xl font-black text-slate-800">{selectedSubject[viewType.toLowerCase()]?.stats.total || 0}</div>
                          </div>
                          <div className="bg-emerald-50/50 p-6 rounded-[2rem] border border-emerald-100 text-center shadow-sm">
                            <div className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Success Logs</div>
                            <div className="text-3xl font-black text-emerald-700">{selectedSubject[viewType.toLowerCase()]?.stats.present || 0}</div>
                          </div>
                          <div className="bg-rose-50/50 p-6 rounded-[2rem] border border-rose-100 text-center shadow-sm">
                            <div className="text-[9px] font-black text-rose-500 uppercase tracking-widest">Missed Hits</div>
                            <div className="text-3xl font-black text-rose-700">{selectedSubject[viewType.toLowerCase()]?.stats.absent || 0}</div>
                          </div>
                        </div>

                        <div className="space-y-12">
                          {/* Attendance History */}
                          <div>
                            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em] mb-6 flex items-center gap-4">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-200"></span> Session Audit History
                            </h4>
                            <div className="border border-slate-100 rounded-[2rem] overflow-hidden shadow-sm">
                              <table className="w-full text-left">
                                <thead className="bg-slate-50 border-b">
                                  <tr>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Authorized By</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase text-center tracking-widest">Status</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {selectedSubject[viewType.toLowerCase()]?.attendance.length === 0 ? (
                                    <tr>
                                      <td colSpan={3} className="px-8 py-12 text-center text-slate-300 font-black text-[10px] uppercase tracking-[0.4em] italic">Zero Audit Records</td>
                                    </tr>
                                  ) : (
                                    selectedSubject[viewType.toLowerCase()]?.attendance.map(record => (
                                      <tr key={record._id} className="border-b hover:bg-slate-50/50 transition-all group">
                                        <td className="px-8 py-6 font-black text-slate-700 text-sm">{new Date(record.date).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                                        <td className="px-8 py-6 text-slate-400 font-bold text-xs uppercase tracking-tight">{record.teacher?.name}</td>
                                        <td className="px-8 py-6 text-center">
                                          <span className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${record.status === 'Present' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                                            {record.status}
                                          </span>
                                        </td>
                                      </tr>
                                    ))
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>

                          {/* Subject Schedule */}
                          <div>
                            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em] mb-6 flex items-center gap-4">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span> Academic Schedule
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {selectedSubject[viewType.toLowerCase()]?.schedule.length === 0 ? (
                                <div className="col-span-2 py-16 text-center bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-200 text-slate-300 font-black text-[10px] uppercase tracking-[0.4em]">Routine Pending</div>
                              ) : (
                                selectedSubject[viewType.toLowerCase()]?.schedule.map(s => (
                                  <div key={s._id} className="bg-white p-6 rounded-[2rem] border border-slate-100 hover:border-blue-300 transition-all flex items-center justify-between group shadow-sm">
                                    <div className="space-y-1">
                                      <div className="text-sm font-black text-slate-800 uppercase tracking-tighter">{new Date(s.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</div>
                                      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Lead: {s.teacher?.name}</div>
                                    </div>
                                    <div className="text-right">
                                      <div className="bg-slate-50 px-4 py-2 rounded-xl text-[10px] font-black text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-inner uppercase tracking-widest">
                                        {s.startTime} - {s.endTime}
                                      </div>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>

                          {/* Study Materials */}
                          <div>
                            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em] mb-6 flex items-center gap-4">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span> Study Materials
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {materials.length === 0 ? (
                                 <div className="col-span-2 py-16 text-center bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-200 text-slate-300 font-black text-[10px] uppercase tracking-[0.4em] italic">Library Empty</div>
                              ) : (
                                 materials.map(m => (
                                   <div key={m._id} className="bg-white p-6 rounded-[2rem] border border-slate-100 hover:border-indigo-500 transition-all flex justify-between items-center group shadow-sm">
                                      <div className="flex items-center gap-5">
                                         <div className="w-12 h-12 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center font-black text-[10px] border border-rose-100 shadow-inner">PDF</div>
                                         <div>
                                            <p className="font-black text-slate-800 text-sm uppercase tracking-tight leading-none">{m.title}</p>
                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-2">Log: {new Date(m.createdAt).toLocaleDateString()}</p>
                                         </div>
                                      </div>
                                      <a 
                                        href={`http://localhost:5000/${m.fileUrl}`} 
                                        target="_blank" 
                                        rel="noreferrer"
                                        className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all shadow-md group-hover:scale-110"
                                      >
                                        󰇘
                                      </a>
                                   </div>
                                 ))
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl h-[600px] border-2 border-dashed flex flex-col items-center justify-center text-slate-300 grayscale opacity-40">
                    <div className="text-9xl mb-8">󰔚</div>
                    <p className="font-black text-sm uppercase tracking-[0.4em]">Target Module Locked</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Timeline Tab - Combined Schedule for EVERYTHING */
            <div className="animate-in slide-in-from-bottom-8 duration-700">
               <div className="bg-white rounded-[3rem] p-12 shadow-xl border border-slate-100 space-y-12">
                  <header className="flex justify-between items-end border-b pb-8 border-slate-100">
                     <div className="space-y-1">
                        <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">Academic Timeline</h3>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em] mt-3 ml-1">Integrated Batch Scheduling Packet</p>
                     </div>
                     <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-6 py-2.5 rounded-full uppercase tracking-widest border border-blue-100 shadow-sm">{allSchedules.length} Total Sessions</span>
                  </header>
                  
                  <div className="space-y-4">
                     {allSchedules.length === 0 ? (
                        <div className="py-32 text-center text-slate-300 font-black uppercase text-xs tracking-[0.6em]">Zero Chronological Data</div>
                     ) : (
                        allSchedules.map((s, idx) => (
                          <div key={idx} className="p-8 bg-slate-50/50 border border-slate-100 rounded-[3rem] flex flex-col md:flex-row justify-between items-center gap-8 group hover:bg-white hover:border-blue-300 hover:shadow-2xl transition-all">
                             <div className="flex items-center gap-8 flex-1">
                                <div className="text-center w-20 h-20 bg-white rounded-3xl flex flex-col items-center justify-center border border-slate-100 group-hover:border-blue-200 transition-all shadow-sm">
                                   <p className="text-3xl font-black text-slate-900 leading-none group-hover:text-blue-600 transition-colors">{new Date(s.date).getDate()}</p>
                                   <p className="text-[10px] font-black text-slate-400 uppercase mt-1.5 leading-none tracking-widest">{new Date(s.date).toLocaleString('default', { month: 'short' })}</p>
                                </div>
                                <div className="space-y-3">
                                   <h4 className="text-2xl font-black text-slate-800 uppercase tracking-tight leading-none group-hover:text-blue-600 transition-colors">{s.subjectName}</h4>
                                   <div className="flex items-center gap-4">
                                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s.code}</span>
                                      <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                                      <span className={`text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest border ${s.type === 'Practical' ? 'bg-amber-50 text-amber-600 border-amber-200 shadow-sm' : 'bg-blue-50 text-blue-600 border-blue-100 shadow-sm'}`}>{s.type}</span>
                                   </div>
                                </div>
                             </div>
                             <div className="flex items-center gap-12">
                                <div className="text-right space-y-1">
                                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Faculty Lead</p>
                                   <p className="text-base font-black text-slate-700 uppercase tracking-tight">{s.teacher?.name}</p>
                                </div>
                                <div className="bg-slate-900 text-white px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl group-hover:bg-blue-600 transition-all shadow-slate-200 group-hover:shadow-blue-200">
                                   {s.startTime} — {s.endTime}
                                </div>
                             </div>
                          </div>
                        ))
                     )}
                  </div>
               </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;