import React from 'react';
import { X, RefreshCw, Pencil, Clock, Trash2 } from 'lucide-react';
import { User, UserRole } from '../../../../../types';

interface DriverScheduleModalProps {
    onClose: () => void;
    users: User[];
    scheduleManagement: any;
}

export const DriverScheduleModal: React.FC<DriverScheduleModalProps> = ({ onClose, users, scheduleManagement }) => {
    const {
        driverSchedules, selectedDriverForSchedule, setSelectedDriverForSchedule,
        scheduleDateRange, setScheduleDateRange, editingSchedule, setEditingSchedule,
        newSchedule, setNewSchedule, refreshSchedules, saveSchedule, deleteSchedule
    } = scheduleManagement;

    const drivers = users.filter(u => u.role === UserRole.DRIVER);

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
            <div className="bg-white rounded-xl shadow-2xl border border-gray-200 w-[95vw] max-w-4xl max-h-[90vh] overflow-y-auto p-6 relative" onClick={e => e.stopPropagation()}>
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400"><X size={20} /></button>
                <h3 className="text-xl font-bold text-gray-800 mb-6">Driver Schedule Management</h3>
                <div className="space-y-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <div className="flex items-center gap-4 flex-wrap">
                            <label className="text-sm font-semibold text-gray-700">Date Range:</label>
                            <input type="date" value={scheduleDateRange.start} onChange={e => setScheduleDateRange({ ...scheduleDateRange, start: e.target.value })} className="border border-gray-300 rounded px-3 py-1.5 text-sm" />
                            <span className="text-gray-500">to</span>
                            <input type="date" value={scheduleDateRange.end} onChange={e => setScheduleDateRange({ ...scheduleDateRange, end: e.target.value })} className="border border-gray-300 rounded px-3 py-1.5 text-sm" />
                            <button onClick={refreshSchedules} className="px-4 py-1.5 bg-emerald-600 text-white rounded text-sm font-semibold flex items-center gap-2"><RefreshCw size={14} /> Refresh</button>
                        </div>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Select Driver:</label>
                        <select value={selectedDriverForSchedule || ''} onChange={e => setSelectedDriverForSchedule(e.target.value || null)} className="w-full md:w-64 border border-gray-300 rounded px-3 py-2 text-sm">
                            <option value="">All Drivers</option>
                            {drivers.map(d => <option key={d.id} value={d.id}>{d.lastName || `Driver ${d.id}`}</option>)}
                        </select>
                    </div>
                    {selectedDriverForSchedule && (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                            <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
                                <div><h4 className="font-bold text-lg text-gray-800">Schedules</h4><p className="text-sm text-gray-500 mt-1">Manage work shifts and days off</p></div>
                                {editingSchedule && <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-100 border border-amber-300 rounded-lg"><Pencil size={14} className="text-amber-700" /><span className="text-sm font-semibold text-amber-800">Editing</span><button onClick={() => setEditingSchedule(null)} className="ml-2 text-amber-700"><X size={16} /></button></div>}
                            </div>
                            <div className="p-4" data-schedule-form>
                                <div className={`space-y-4 ${editingSchedule ? 'bg-amber-50/50 p-4 rounded-lg border-2 border-amber-200' : ''}`}>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                        <div><label className="text-xs font-semibold text-gray-500">Date</label><input type="date" className="w-full border rounded p-2 text-sm" value={newSchedule.date} onChange={e => setNewSchedule({ ...newSchedule, date: e.target.value })} /></div>
                                        <div><label className="text-xs font-semibold text-gray-500">Start</label><input type="time" className="w-full border rounded p-2 text-sm" value={newSchedule.shift_start} onChange={e => setNewSchedule({ ...newSchedule, shift_start: e.target.value })} /></div>
                                        <div><label className="text-xs font-semibold text-gray-500">End</label><input type="time" className="w-full border rounded p-2 text-sm" value={newSchedule.shift_end} onChange={e => setNewSchedule({ ...newSchedule, shift_end: e.target.value })} /></div>
                                        <div className="flex items-end"><button onClick={saveSchedule} className={`w-full px-4 py-2 rounded-lg text-sm font-bold text-white ${editingSchedule ? 'bg-amber-600' : 'bg-emerald-600'}`}>{editingSchedule ? 'Update' : 'Add'}</button></div>
                                    </div>
                                    <div className="flex items-center gap-2"><input type="checkbox" checked={newSchedule.is_day_off} onChange={e => setNewSchedule({ ...newSchedule, is_day_off: e.target.checked })} /><label className="text-sm">Day Off</label></div>
                                    <div><label className="text-xs font-semibold text-gray-500">Notes</label><input type="text" className="w-full border border-gray-300 rounded p-2 text-sm" value={newSchedule.notes || ''} onChange={e => setNewSchedule({ ...newSchedule, notes: e.target.value || null })} placeholder="Additional notes..." /></div>
                                </div>
                                <div className="mt-6 space-y-2">
                                    {driverSchedules.filter((s: any) => s.driver_id === selectedDriverForSchedule).map((s: any) => (
                                        <div key={s.id} className={`flex items-center justify-between p-3 rounded-lg ${editingSchedule?.id === s.id ? 'bg-amber-100 border-2 border-amber-400 shadow-md' : 'bg-gray-50 border border-gray-200'}`}>
                                            <div className="flex items-center gap-4"><Clock size={16} className="text-gray-400" /><div><div className="font-semibold text-sm">{s.date}</div><div className="text-xs">{s.is_day_off ? <span className="text-red-700 font-bold">Day Off</span> : `${s.shift_start.substring(0,5)} - ${s.shift_end.substring(0,5)}`}{s.notes && <span className="ml-2 text-gray-400">• {s.notes}</span>}</div></div></div>
                                            <div className="flex gap-2"><button onClick={() => { setEditingSchedule(s); setNewSchedule(s); }} className="p-1.5 rounded text-emerald-600"><Pencil size={14} /></button><button onClick={() => deleteSchedule(s.driver_id, s.date)} className="text-red-500 p-1.5 rounded"><Trash2 size={14} /></button></div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
