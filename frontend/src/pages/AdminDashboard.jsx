import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import API from '../api/axios.js';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('batches');
  const [users, setUsers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState(null);

  // Forms
  const [batchName, setBatchName] = useState('');
  const [bulkStudents, setBulkStudents] = useState('');
  const [studentPass, setStudentPass] = useState('student123');

  // Assignment
  const [newSubName, setNewSubName] = useState('');
  const [newSubCode, setNewSubCode] = useState('');
  const [asgnTeacher, setAsgnTeacher] = useState('');
  const [asgnType, setAsgnType] = useState('Both'); // Choice of Theory, Practical, or Both
  const [isNewTeacher, setIsNewTeacher] = useState(false);
  const [tName, setTName] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tPass, setTPass] = useState('teacher123');

  // Group Management
  const [groupName, setGroupName] = useState('');
  const [selectedGroupStudents, setSelectedGroupStudents] = useState([]);
  const [managingGroupIndex, setManagingGroupIndex] = useState(null);

  // Scheduling
  const [schedules, setSchedules] = useState([]);
  const [schDate, setSchDate] = useState('');
  const [schStart, setSchStart] = useState('');
  const [schEnd, setSchEnd] = useState('');
  const [schGroup, setSchGroup] = useState('All');

  // Editing
  const [editingSubject, setEditingSubject] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedBatch?._id) {
      fetchSchedules(selectedBatch._id);
    }
  }, [selectedBatch?._id]);

  const fetchData = async () => {
    try {
      const [u, s, b] = await Promise.all([
        API.get('/admin/users'),
        API.get('/admin/subjects'),
        API.get('/admin/batches')
      ]);
      setUsers(u.data || []);
      setSubjects(s.data || []);
      setBatches(b.data || []);
      if (selectedBatch) {
        const updated = b.data.find(x => x._id === selectedBatch._id);
        if (updated) setSelectedBatch(updated);
      }
    } catch (err) { console.error(err); }
  };

  const fetchSchedules = async (batchId) => {
    try {
      const res = await API.get(`/admin/schedule/${batchId}`);
      setSchedules(res.data || []);
    } catch (err) { console.error(err); }
  };

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    try {
      await API.post('/admin/batches', { name: batchName, students: [] });
      setBatchName('');
      fetchData();
    } catch (err) { alert('Error creating batch'); }
  };

  const handleDeleteBatch = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this batch?')) return;
    try {
      await API.delete(`/admin/batches/${id}`);
      fetchData();
    } catch (err) { alert('Error deleting batch'); }
  };

  const handleBulkAddStudents = async (e) => {
    e.preventDefault();
    if (!selectedBatch) return;
    const lines = bulkStudents.split('\n').filter(l => l.trim());
    try {
      const studentIds = [];
      for (let line of lines) {
        const [name, email] = line.split(',').map(s => s.trim());
        if (name && email) {
          const res = await API.post('/admin/users', { name, email, password: studentPass, role: 'student' });
          studentIds.push(res.data._id);
        }
      }
      await API.post('/admin/add-students', { batchId: selectedBatch._id, studentIds });
      setBulkStudents('');
      fetchData();
      alert('Students enrolled!');
    } catch (err) { alert('Error adding students'); }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!selectedBatch) return;
    try {
      const updatedGroups = [...(selectedBatch.groups || []), { name: groupName, students: [] }];
      const res = await API.put(`/admin/batches/${selectedBatch._id}`, { ...selectedBatch, groups: updatedGroups });
      setSelectedBatch(res.data);
      setGroupName('');
      alert('Group created! Click Manage to add students.');
    } catch (err) { alert('Error creating group'); }
  };

  const handleToggleStudentInGroup = async (studentId, isInThisGroup) => {
    if (managingGroupIndex === null || !selectedBatch) return;
    
    const updatedGroups = (selectedBatch.groups || []).map((g, idx) => {
      const studentIds = g.students?.map(s => s._id || s) || [];
      const filteredIds = studentIds.filter(id => id.toString() !== studentId.toString());
      
      if (idx === managingGroupIndex && !isInThisGroup) {
        return { ...g, students: [...filteredIds, studentId] };
      }
      return { ...g, students: filteredIds };
    });

    try {
      const res = await API.put(`/admin/batches/${selectedBatch._id}`, { ...selectedBatch, groups: updatedGroups });
      setSelectedBatch(res.data);
    } catch (err) { alert('Error updating group members'); }
  };

  const handleDeleteGroup = async (index) => {
    if (!window.confirm('Delete this group?')) return;
    try {
      const updatedGroups = selectedBatch.groups.filter((_, i) => i !== index);
      const res = await API.put(`/admin/batches/${selectedBatch._id}`, { ...selectedBatch, groups: updatedGroups });
      setSelectedBatch(res.data);
      if (managingGroupIndex === index) setManagingGroupIndex(null);
    } catch (err) { alert('Error deleting group'); }
  };

  const handleCreateAndAssignSubject = async (e) => {
    e.preventDefault();
    try {
      let teacherId = asgnTeacher;

      if (isNewTeacher) {
        if (!tName || !tEmail) return alert('New teacher details required');
        const userRes = await API.post('/admin/users', { 
          name: tName, 
          email: tEmail, 
          password: tPass, 
          role: 'teacher' 
        });
        teacherId = userRes.data._id;
      }

      if (!teacherId) return alert('Select or Create a teacher');

      const subRes = await API.post('/admin/subjects', { name: newSubName, code: newSubCode });
      await API.post('/admin/assign-subject', { 
        batchId: selectedBatch._id, 
        subject: subRes.data._id, 
        teacher: teacherId,
        type: 'Both'
      });
      setNewSubName(''); setNewSubCode(''); setAsgnTeacher('');
      setTName(''); setTEmail(''); setIsNewTeacher(false);
      fetchData();
      alert('Subject assigned successfully!');
    } catch (err) { alert(err.response?.data?.message || 'Error processing request'); }
  };

  const handleRemoveAssignment = async (subjectId) => {
    if (!window.confirm('Delete this subject permanently?')) return;
    try {
      await API.delete(`/admin/subjects/${subjectId}`);
      fetchData();
      alert('Subject deleted!');
    } catch (err) { alert('Error removing subject'); }
  };

  const handleAddSchedule = async (type) => {
    try {
      const asgn = selectedBatch?.assignments?.find(a => a.subject?._id === editingSubject?._id);
      if (!asgn) return alert('Assignment not found');
      await API.post('/admin/schedule', {
        batchId: selectedBatch._id,
        subject: editingSubject._id,
        teacher: asgn.teacher?._id,
        type: type,
        date: schDate,
        startTime: schStart,
        endTime: schEnd,
        group: type === 'Theory' ? 'All' : schGroup
      });
      setSchDate(''); setSchStart(''); setSchEnd(''); setSchGroup('All');
      fetchSchedules(selectedBatch._id);
      alert('Schedule added!');
    } catch (err) { alert(err.response?.data?.message || 'Error adding schedule'); }
  };

  const handleDeleteSchedule = async (id) => {
    if (!window.confirm('Delete this schedule?')) return;
    try {
      await API.delete(`/admin/schedule/${id}`);
      fetchSchedules(selectedBatch?._id);
    } catch (err) { alert('Error deleting schedule'); }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <nav className="bg-indigo-900 text-white p-4 px-8 flex justify-between items-center shadow-lg sticky top-0 z-50">
        <h1 className="text-xl font-black tracking-tighter uppercase">Attendance Admin</h1>
        <div className="flex items-center gap-6">
          <span className="text-[10px] font-bold opacity-60 uppercase tracking-widest">{user?.name}</span>
          <button onClick={logout} className="bg-white/10 hover:bg-white/20 px-4 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all">Logout</button>
        </div>
      </nav>

      <div className="flex flex-1">
        <aside className="w-64 bg-white border-r p-4 space-y-2 hidden md:block">
          {[
            { id: 'batches', label: 'Batches', icon: '📁' },
            { id: 'subjects', label: 'Subject Master', icon: '📚' },
            { id: 'teachers', label: 'Faculty', icon: '👨‍🏫' },
          ].map(t => (
            <button key={t.id} onClick={() => { setActiveTab(t.id); setSelectedBatch(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === t.id && !selectedBatch ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'}`}>
              <span>{t.icon}</span> {t.label}
            </button>
          ))}
        </aside>

        <main className="flex-1 p-8 overflow-y-auto">
          {activeTab === 'batches' && !selectedBatch && (
            <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
              <div className="flex justify-between items-center bg-white p-6 rounded-2xl border shadow-sm">
                <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Batches</h2>
                <form onSubmit={handleCreateBatch} className="flex gap-2">
                  <input value={batchName} onChange={e => setBatchName(e.target.value)} placeholder="Batch Name" className="p-2 border rounded-xl text-sm outline-none focus:border-indigo-500" required />
                  <button className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-md">Create</button>
                </form>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {batches.map(b => (
                  <div key={b._id} onClick={() => setSelectedBatch(b)} className="bg-white p-6 rounded-3xl border hover:border-indigo-500 hover:shadow-xl transition-all cursor-pointer group">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-xl font-black text-slate-800 uppercase">{b.name}</h3>
                      <button onClick={(e) => handleDeleteBatch(e, b._id)} className="text-slate-300 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100">✕</button>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <span>{b.students?.length || 0} Students</span>
                      <span className="text-indigo-600 group-hover:translate-x-1 transition-all">Manage →</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedBatch && (
            <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
              <button onClick={() => setSelectedBatch(null)} className="text-indigo-600 font-bold text-sm mb-4 inline-block hover:underline">← Back to Batches</button>
              
              <div className="bg-white p-8 rounded-[2.5rem] border shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16"></div>
                <div className="relative">
                  <h2 className="text-4xl font-black text-slate-800 uppercase tracking-tighter mb-2">{selectedBatch.name}</h2>
                  <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Batch Administration Panel</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-8">
                  <div className="bg-white p-8 rounded-3xl border shadow-sm space-y-6">
                    <h3 className="text-xl font-black text-slate-800 uppercase">1. Students & Roster</h3>
                    <div className="max-h-60 overflow-y-auto space-y-2 pr-2 scrollbar-thin scrollbar-thumb-slate-100">
                      {selectedBatch.students?.map(s => (
                        <div key={s._id} className="p-3 bg-slate-50 rounded-xl flex justify-between items-center border border-transparent hover:border-indigo-100 transition-all">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-slate-700">{s.name}</span>
                          </div>
                          <span className="text-[9px] font-bold text-slate-400 uppercase">{s.email}</span>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={handleBulkAddStudents} className="space-y-3 pt-4 border-t">
                      <textarea value={bulkStudents} onChange={e => setBulkStudents(e.target.value)} placeholder="Student Name, Email (one per line)" className="w-full p-3 bg-slate-50 border rounded-xl text-xs font-medium outline-none focus:border-indigo-500" rows="3" required />
                      <button className="w-full bg-slate-900 text-white py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all">Enroll Bulk Students</button>
                    </form>
                  </div>

                  <div className="bg-white p-8 rounded-3xl border shadow-sm space-y-6">
                    <h3 className="text-xl font-black text-slate-800 uppercase flex justify-between items-center">
                      2. Practical Groups
                      {managingGroupIndex !== null && (
                        <button onClick={() => setManagingGroupIndex(null)} className="text-[10px] font-black text-indigo-600 border border-indigo-100 px-3 py-1 rounded-full bg-indigo-50">View Groups</button>
                      )}
                    </h3>
                    
                    {managingGroupIndex === null ? (
                      <div className="space-y-3">
                        {selectedBatch.groups?.map((g, i) => (
                          <div key={i} className="p-4 bg-amber-50/50 rounded-2xl border border-amber-100 flex justify-between items-center group">
                            <div>
                              <span className="font-black text-amber-700 text-xs uppercase tracking-widest">{g.name}</span>
                              <p className="text-[9px] font-bold text-amber-600 mt-1">{g.students?.length || 0} Students Assigned</p>
                            </div>
                            <div className="flex gap-2">
                               <button onClick={() => setManagingGroupIndex(i)} className="text-indigo-600 text-xs font-black uppercase tracking-widest bg-white px-3 py-1 rounded-lg border border-indigo-100 shadow-sm">Manage</button>
                               <button onClick={() => handleDeleteGroup(i)} className="text-rose-400 hover:text-rose-600 transition-all text-sm px-2">✕</button>
                            </div>
                          </div>
                        ))}
                        {(!selectedBatch.groups || selectedBatch.groups.length === 0) && <div className="py-10 text-center opacity-20 font-black uppercase text-[10px] tracking-widest">No Groups Defined</div>}
                        <form onSubmit={handleCreateGroup} className="space-y-3 pt-4 border-t">
                          <div className="flex gap-2">
                            <input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="Group Name (e.g. B1)" className="flex-1 p-2 border rounded-xl text-xs font-bold outline-none focus:border-amber-500" required />
                            <button className="bg-amber-500 text-white px-6 py-2 rounded-xl font-black text-[10px] uppercase hover:bg-amber-600 transition-all shadow-md">+ Add Name</button>
                          </div>
                        </form>
                      </div>
                    ) : (
                      <div className="space-y-4 animate-in fade-in slide-in-from-top-4">
                        <div className="p-4 bg-indigo-900 rounded-2xl text-white">
                           <p className="text-[9px] font-black text-indigo-300 uppercase tracking-widest mb-1">Managing Members for:</p>
                           <h4 className="text-xl font-black uppercase tracking-tighter">{selectedBatch?.groups[managingGroupIndex]?.name}</h4>
                        </div>
                        <div className="space-y-1 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                           {selectedBatch.students?.filter(s => {
                             const isInCurrentGroup = selectedBatch.groups[managingGroupIndex]?.students?.some(gs => (gs._id || gs) === s._id);
                             const isInOtherGroup = selectedBatch.groups?.some((g, idx) => idx !== managingGroupIndex && g.students?.some(gs => (gs._id || gs) === s._id));
                             return isInCurrentGroup || !isInOtherGroup;
                           }).map(s => {
                             const isInGroup = selectedBatch.groups[managingGroupIndex]?.students?.some(gs => (gs._id || gs) === s._id);
                             return (
                               <div key={s._id} className={`p-3 rounded-xl flex justify-between items-center transition-all ${isInGroup ? 'bg-indigo-50 border border-indigo-100 shadow-sm' : 'bg-slate-50 border border-transparent opacity-60'}`}>
                                  <div className="flex items-center gap-3">
                                     <input 
                                        type="checkbox" 
                                        checked={isInGroup} 
                                        onChange={() => handleToggleStudentInGroup(s._id, isInGroup)}
                                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer" 
                                     />
                                     <span className="text-xs font-bold text-slate-700">{s.name}</span>
                                  </div>
                               </div>
                             );
                           })}
                        </div>
                        <button onClick={() => setManagingGroupIndex(null)} className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-black text-[10px] uppercase tracking-widest shadow-lg">Save & Exit</button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-white p-8 rounded-3xl border shadow-sm space-y-6">
                  <h3 className="text-xl font-black text-slate-800 uppercase">3. Subjects & Routing</h3>
                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-100">
                    {Array.from(new Set(selectedBatch.assignments?.map(a => a.subject?._id))).map(subId => {
                      const assignment = selectedBatch.assignments.find(a => a.subject?._id === subId);
                      const sub = assignment?.subject;
                      return (
                        <div key={subId} className="p-5 bg-slate-50 rounded-3xl border hover:border-indigo-200 transition-all group">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h4 className="font-black text-slate-800 uppercase text-sm leading-none">{sub?.name}</h4>
                              <p className="text-[9px] font-black text-slate-400 mt-1 tracking-widest">{sub?.code}</p>
                            </div>
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                              <button onClick={() => handleRemoveAssignment(sub?._id)} className="text-rose-500 font-black text-[9px] uppercase px-3 py-1 bg-white rounded-lg border shadow-sm">Remove</button>
                              <button onClick={() => setEditingSubject(sub)} className="text-indigo-600 font-black text-[9px] uppercase px-3 py-1 bg-white rounded-lg border shadow-sm">Manage</button>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {selectedBatch.assignments?.filter(a => a.subject?._id === subId).map(a => (
                               <span key={a._id} className={`text-[8px] font-black px-2 py-0.5 rounded-full uppercase border ${a.type === 'Practical' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-indigo-50 text-indigo-600 border-indigo-100'}`}>{a.type}: {a.teacher?.name}</span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={handleCreateAndAssignSubject} className="space-y-4 pt-6 border-t">
                    <div className="grid grid-cols-2 gap-2">
                      <input value={newSubName} onChange={e => setNewSubName(e.target.value)} placeholder="Subject Name" className="p-2 border rounded-xl text-xs font-bold outline-none focus:border-indigo-500" required />
                      <input value={newSubCode} onChange={e => setNewSubCode(e.target.value)} placeholder="Code" className="p-2 border rounded-xl text-xs font-bold outline-none focus:border-indigo-500" required />
                    </div>
                    
                    <div className="bg-slate-50 p-3 rounded-xl border flex flex-col gap-1 shadow-inner">
                       <div className="flex items-center justify-between">
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Faculty Origin</span>
                          <button type="button" onClick={() => setIsNewTeacher(!isNewTeacher)} className="text-[9px] font-black text-indigo-600 uppercase underline decoration-2 underline-offset-4">
                             {isNewTeacher ? 'Using: New Account' : 'Using: Existing Roster'}
                          </button>
                       </div>

                       {isNewTeacher ? (
                          <div className="space-y-2 animate-in fade-in duration-300 pt-2">
                             <input value={tName} onChange={e => setTName(e.target.value)} placeholder="Teacher Name" className="w-full p-2 border rounded-lg text-xs font-bold outline-none focus:border-indigo-500" required />
                             <input value={tEmail} onChange={e => setTEmail(e.target.value)} placeholder="Email Address" className="w-full p-2 border rounded-lg text-xs font-bold outline-none focus:border-indigo-500" required />
                             <input value={tPass} onChange={e => setTPass(e.target.value)} placeholder="Password" type="password" className="w-full p-2 border rounded-lg text-xs font-bold outline-none focus:border-indigo-500" required />
                          </div>
                       ) : (
                          <select value={asgnTeacher} onChange={e => setAsgnTeacher(e.target.value)} className="w-full p-2 border rounded-xl text-xs font-bold outline-none focus:border-indigo-500 mt-1" required={!isNewTeacher}>
                             <option value="">-- SELECT EXISTING FACULTY --</option>
                             {users.filter(u => u.role === 'teacher').map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                          </select>
                       )}
                    </div>

                    <button className="w-full bg-indigo-600 text-white py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all">Link New Subject</button>
                  </form>
                </div>
              </div>

              <div className="bg-white p-10 rounded-[3.5rem] border shadow-sm space-y-8">
                <h3 className="text-3xl font-black text-slate-800 uppercase tracking-tighter text-center">Full Batch Timetable</h3>
                <div className="space-y-10">
                  {(!selectedBatch.assignments || selectedBatch.assignments.length === 0) ? (
                    <div className="py-20 text-center border-2 border-dashed rounded-3xl opacity-20 font-black uppercase tracking-widest">No Routing Established</div>
                  ) : (
                    Array.from(new Set(selectedBatch.assignments?.map(a => a.subject?._id))).map(subId => {
                      const subjectSchedules = schedules.filter(s => s.subject?._id === subId);
                      const assignment = selectedBatch.assignments.find(a => a.subject?._id === subId);
                      const sub = assignment?.subject;
                      const theorySch = subjectSchedules.filter(s => s.type === 'Theory').sort((a,b) => new Date(a.date) - new Date(b.date));
                      const practicalSch = subjectSchedules.filter(s => s.type === 'Practical').sort((a,b) => new Date(a.date) - new Date(b.date));

                      return (
                        <div key={subId} className="bg-slate-50 rounded-[2rem] border overflow-hidden shadow-sm">
                          <div className="bg-indigo-900 p-6 px-10 flex justify-between items-center text-white">
                            <div>
                              <h4 className="text-2xl font-black uppercase leading-none">{sub?.name}</h4>
                              <p className="text-indigo-400 text-[9px] font-black uppercase tracking-widest mt-2">{sub?.code}</p>
                            </div>
                            <span className="text-sm font-bold">{assignment?.teacher?.name}</span>
                          </div>

                          <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 bg-white">
                            <div className="space-y-4">
                              <h5 className="font-black text-slate-800 uppercase text-xs tracking-widest border-b pb-3 text-indigo-600">Theory Track</h5>
                              <div className="grid grid-cols-1 gap-2">
                                {theorySch.map((s, i) => (
                                  <div key={i} className="p-4 bg-slate-50 rounded-2xl flex justify-between items-center group/sch border border-transparent hover:border-indigo-300 transition-all">
                                    <div>
                                      <p className="text-[10px] font-black text-slate-800 uppercase">{new Date(s.date).toLocaleDateString()}</p>
                                      <p className="text-[9px] font-bold text-slate-400 uppercase">{s.startTime} — {s.endTime}</p>
                                    </div>
                                    <button onClick={() => handleDeleteSchedule(s._id)} className="w-6 h-6 rounded-full text-rose-300 hover:text-rose-500 opacity-0 group-hover/sch:opacity-100 transition-all">✕</button>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-4">
                              <h5 className="font-black text-slate-800 uppercase text-xs tracking-widest border-b pb-3 text-amber-600">Practical Track</h5>
                              <div className="space-y-6">
                                {Array.from(new Set(practicalSch.map(s => s.group))).sort().map(grpName => (
                                  <div key={grpName} className="space-y-2">
                                    <div className="flex items-center gap-2 px-2">
                                       <div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div>
                                       <span className="text-[10px] font-black text-amber-600 uppercase tracking-widest">{grpName}</span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2">
                                      {practicalSch.filter(s => s.group === grpName).map((s, i) => (
                                        <div key={i} className="p-4 bg-amber-50/20 rounded-2xl flex justify-between items-center group/sch border border-transparent hover:border-amber-300 transition-all">
                                          <div>
                                            <p className="text-[10px] font-black text-slate-800 uppercase">{new Date(s.date).toLocaleDateString()}</p>
                                            <p className="text-[9px] font-bold text-slate-400 uppercase">{s.startTime} — {s.endTime}</p>
                                          </div>
                                          <button onClick={() => handleDeleteSchedule(s._id)} className="w-6 h-6 rounded-full text-rose-300 hover:text-rose-500 opacity-0 group-hover/sch:opacity-100 transition-all">✕</button>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Subject Hub Modal */}
              {editingSubject && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                  <div className="bg-white w-full max-w-5xl max-h-[90vh] rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden border">
                    <div className="p-8 bg-indigo-900 text-white flex justify-between items-center">
                       <h2 className="text-3xl font-black tracking-tight uppercase leading-none">{editingSubject.name}</h2>
                       <button onClick={() => setEditingSubject(null)} className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center font-bold">✕</button>
                    </div>
                    <div className="px-8 pt-8 pb-4 border-b bg-slate-50/50">
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4 ml-1">Component Configuration</p>
                       <div className="flex gap-4">
                          {['Theory', 'Practical'].map(t => {
                            const isTheoryActive = selectedBatch.assignments.some(a => a.subject?._id === editingSubject._id && (a.type === 'Theory' || a.type === 'Both'));
                            const isPracticalActive = selectedBatch.assignments.some(a => a.subject?._id === editingSubject._id && (a.type === 'Practical' || a.type === 'Both'));
                            const isActive = t === 'Theory' ? isTheoryActive : isPracticalActive;
                            
                            return (
                              <button 
                                key={t}
                                type="button"
                                onClick={async () => {
                                  let newTheory = isTheoryActive; let newPractical = isPracticalActive;
                                  if (t === 'Theory') newTheory = !isTheoryActive; else newPractical = !isPracticalActive;
                                  if (!newTheory && !newPractical) return alert('At least one component must be active');
                                  
                                  let newType = 'Both';
                                  if (newTheory && !newPractical) newType = 'Theory';
                                  else if (!newTheory && newPractical) newType = 'Practical';

                                  const updatedAsgns = selectedBatch.assignments.map(a => a.subject?._id === editingSubject._id ? { ...a, type: newType } : a);
                                  try {
                                    const res = await API.put(`/admin/batches/${selectedBatch._id}`, { ...selectedBatch, assignments: updatedAsgns });
                                    setSelectedBatch(res.data);
                                    fetchData();
                                  } catch (err) { alert('Update failed'); }
                                }}
                                className={`flex-1 py-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-1 ${isActive ? 'bg-white border-indigo-600 shadow-md ring-4 ring-indigo-50' : 'bg-slate-100 border-transparent opacity-40 grayscale'}`}
                              >
                                <span className="text-xl">{t === 'Theory' ? '📖' : '🧪'}</span>
                                <span className="font-black text-[10px] uppercase tracking-widest">{t} {isActive ? 'Enabled' : 'Disabled'}</span>
                              </button>
                            );
                          })}
                       </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-8 space-y-12">
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                          {['Theory', 'Practical'].map(type => {
                             const isEnabled = selectedBatch.assignments.some(a => a.subject?._id === editingSubject._id && (a.type === type || a.type === 'Both'));
                             
                             if (!isEnabled) return (
                               <div key={type} className="p-10 bg-slate-50/50 rounded-[2rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-300 opacity-60">
                                  <span className="text-4xl mb-2">{type === 'Theory' ? '📖' : '🧪'}</span>
                                  <p className="text-[10px] font-black uppercase tracking-widest">{type} Component Closed</p>
                                  <p className="text-[8px] font-bold mt-1">Enable above to schedule classes</p>
                               </div>
                             );

                             return (
                               <div key={type} className="space-y-6">
                                  <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight pb-2 border-b">{type} Scheduling</h4>
                                  <form onSubmit={(e) => { e.preventDefault(); handleAddSchedule(type); }} className="p-6 bg-slate-50 rounded-3xl border space-y-4 shadow-inner">
                                     <div className="space-y-3">
                                        <input type="date" value={schDate} onChange={e => setSchDate(e.target.value)} className="w-full p-2 border rounded-xl text-xs font-bold outline-none focus:border-indigo-500" required />
                                        <div className="grid grid-cols-2 gap-2">
                                           <input type="time" value={schStart} onChange={e => setSchStart(e.target.value)} className="w-full p-2 border rounded-xl text-xs font-bold outline-none focus:border-indigo-500" required />
                                           <input type="time" value={schEnd} onChange={e => setSchEnd(e.target.value)} className="w-full p-2 border rounded-xl text-xs font-bold outline-none focus:border-indigo-500" required />
                                        </div>
                                        {type === 'Practical' && (
                                          <select value={schGroup} onChange={e => setSchGroup(e.target.value)} className="w-full p-2 border rounded-xl text-xs font-bold outline-none focus:border-indigo-500">
                                             <option value="All">Whole Batch</option>
                                             {selectedBatch.groups?.map(g => <option key={g.name} value={g.name}>{g.name}</option>)}
                                          </select>
                                        )}
                                     </div>
                                     <button className={`w-full py-3 rounded-xl font-black text-[10px] uppercase text-white shadow-lg ${type === 'Theory' ? 'bg-indigo-600' : 'bg-amber-500'}`}>Log Session</button>
                                  </form>

                                  <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Session History</p>
                                     {schedules
                                       .filter(s => s.subject?._id === editingSubject._id && s.type === type)
                                       .sort((a,b) => new Date(b.date) - new Date(a.date))
                                       .map((s, i) => (
                                         <div key={i} className="p-3 bg-white border rounded-xl flex justify-between items-center group/item hover:border-indigo-300 transition-all shadow-sm">
                                            <div>
                                               <p className="text-[10px] font-black text-slate-800 uppercase leading-none">{new Date(s.date).toLocaleDateString()}</p>
                                               <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">{s.startTime} — {s.endTime}</p>
                                               {type === 'Practical' && <span className="text-[8px] font-black text-indigo-500 uppercase">{s.group}</span>}
                                            </div>
                                            <button onClick={() => handleDeleteSchedule(s._id)} className="w-8 h-8 rounded-lg text-rose-300 hover:text-rose-500 transition-all opacity-0 group-hover/item:opacity-100">✕</button>
                                         </div>
                                     ))}
                                  </div>
                               </div>
                             );
                          })}
                       </div>
                    </div>
                    <div className="p-6 bg-slate-50 border-t flex justify-center">
                       <button onClick={() => setEditingSubject(null)} className="bg-slate-900 text-white px-20 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-xl">Confirm All Changes</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'subjects' && (
            <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in duration-500 py-10">
               <div className="space-y-16">
                  {batches.map(batch => (
                    <div key={batch._id} className="space-y-6">
                       <div className="flex items-center gap-6 px-4">
                          <h3 className="text-sm font-black text-indigo-600 uppercase tracking-[0.4em] whitespace-nowrap">{batch.name}</h3>
                          <div className="h-px w-full bg-slate-200"></div>
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-4">
                          {(!batch.assignments || batch.assignments.length === 0) ? (
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest pl-2">No subjects assigned</p>
                          ) : (
                            Array.from(new Set(batch.assignments?.map(a => a.subject?._id))).map(subId => {
                              const assignment = batch.assignments.find(a => a.subject?._id === subId);
                              const sub = assignment?.subject;
                              if (!sub) return null;
                              return (
                                <div key={subId} className="p-5 bg-white rounded-2xl border border-slate-100 flex flex-col gap-1 shadow-sm">
                                   <h4 className="text-xs font-black text-slate-800 uppercase tracking-tight">{sub.name}</h4>
                                   <div className="flex items-center gap-2">
                                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest tracking-[0.2em]">Professor:</span>
                                      <span className="text-[10px] font-bold text-slate-600 uppercase">{assignment?.teacher?.name}</span>
                                   </div>
                                </div>
                              );
                            })
                          )}
                       </div>
                    </div>
                  ))}
               </div>
            </div>
          )}

          {activeTab === 'teachers' && (
             <div className="max-w-3xl mx-auto space-y-4 animate-in fade-in duration-500">
                <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase mb-8">Faculty</h2>
                {users.filter(u => u.role === 'teacher').map(t => (
                  <div key={t._id} className="p-6 bg-white rounded-2xl border flex justify-between items-center shadow-sm">
                    <span className="font-black text-slate-800 uppercase text-sm">{t.name}</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.email}</span>
                  </div>
                ))}
             </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;