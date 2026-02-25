import React, { useState, useEffect } from "react";
import { 
  Menu, 
  Users, 
  UserPlus, 
  UserCheck, 
  DollarSign, 
  Download, 
  Save,
  ChevronRight,
  ChevronLeft,
  X,
  LayoutDashboard,
  Calendar as CalendarIcon,
  Settings,
  HelpCircle,
  LogOut
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval,
  parseISO
} from "date-fns";

interface Stats {
  date: string;
  new_patients: number;
  old_patients: number;
  total_patients: number;
  revenue: number;
}

export default function App() {
  const [view, setView] = useState<"dashboard" | "calendar">("dashboard");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [monthStats, setMonthStats] = useState<Stats[]>([]);
  const [stats, setStats] = useState<Stats>({
    date: selectedDate,
    new_patients: 0,
    old_patients: 0,
    total_patients: 0,
    revenue: 0
  });
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success">("idle");

  useEffect(() => {
    fetchStats(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    fetchMonthStats(currentMonth);
  }, [currentMonth]);

  const fetchMonthStats = async (date: Date) => {
    try {
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const response = await fetch(`/api/stats/month/${year}/${month}`);
      const data = await response.json();
      setMonthStats(data);
    } catch (error) {
      console.error("Failed to fetch month stats:", error);
    }
  };

  const fetchStats = async (date: string) => {
    if (isEditing) return; // Don't overwrite unsaved changes
    setIsLoading(true);
    try {
      const response = await fetch(`/api/stats/${date}`);
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (saveStatus === "saving") return;
    setSaveStatus("saving");
    try {
      // Use a functional update or capture the latest state carefully
      // Since we are in an async function, we should be careful with 'stats'
      // But in this simple app, 'stats' from the closure is usually fine if not rapidly changing
      const currentStats = { ...stats }; 
      const newPatients = Number(currentStats.new_patients) || 0;
      const oldPatients = Number(currentStats.old_patients) || 0;
      const totalPatients = newPatients + oldPatients;
      
      const payload = { 
        ...currentStats, 
        date: selectedDate,
        new_patients: newPatients,
        old_patients: oldPatients,
        total_patients: totalPatients,
        revenue: Number(currentStats.revenue) || 0
      };
      
      console.log("Saving payload:", payload);

      const response = await fetch(`/api/stats/${selectedDate}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (response.ok) {
        setSaveStatus("success");
        setIsEditing(false);
        setStats(payload);
        fetchMonthStats(currentMonth);
        setTimeout(() => setSaveStatus("idle"), 2000);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Server rejected the save request");
      }
    } catch (error) {
      console.error("Failed to save stats:", error);
      alert(`Save Failed: ${error instanceof Error ? error.message : "Unknown error"}`);
      setSaveStatus("idle");
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    fetchStats(selectedDate); // Revert to database state
  };

  const handleExport = () => {
    window.location.href = "/api/export/monthly";
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* App Bar */}
      <header className="bg-indigo-600 text-white p-4 sticky top-0 z-30 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsMenuOpen(true)}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <Menu size={24} />
          </button>
          <h1 className="text-xl font-semibold">Patient Dashboard</h1>
        </div>
        <div className="flex items-center gap-2">
          {isEditing ? (
            <div className="flex items-center gap-2">
              <button 
                onClick={handleCancel}
                className="text-white/80 hover:text-white px-3 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button 
                onClick={handleSave}
                disabled={saveStatus === "saving"}
                className="flex items-center gap-2 bg-white text-indigo-600 px-4 py-2 rounded-full font-bold shadow-sm hover:bg-indigo-50 transition-all disabled:opacity-50"
              >
                <Save size={18} />
                {saveStatus === "saving" ? "..." : "Save"}
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setIsEditing(true)}
              className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-full font-medium transition-all"
            >
              Edit Stats
            </button>
          )}
        </div>
      </header>

      {/* Sidebar Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-72 bg-white z-50 shadow-2xl flex flex-col"
            >
              <div className="p-6 bg-indigo-600 text-white">
                <div className="flex justify-between items-start mb-6">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
                    <Users size={32} />
                  </div>
                  <button onClick={() => setIsMenuOpen(false)} className="p-1 hover:bg-white/10 rounded-full">
                    <X size={24} />
                  </button>
                </div>
                <h2 className="text-xl font-bold">Admin Portal</h2>
                <p className="text-indigo-100 text-sm">Medical Management System</p>
              </div>

              <nav className="flex-1 p-4 space-y-2">
                <button 
                  onClick={() => {
                    setView("dashboard");
                    setIsMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-4 p-3 rounded-xl transition-colors ${view === "dashboard" ? "bg-indigo-50 text-indigo-700 font-medium" : "hover:bg-slate-50 text-slate-600"}`}
                >
                  <LayoutDashboard size={20} /> Dashboard
                </button>
                <button 
                  onClick={() => {
                    setView("calendar");
                    setIsMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-4 p-3 rounded-xl transition-colors ${view === "calendar" ? "bg-indigo-50 text-indigo-700 font-medium" : "hover:bg-slate-50 text-slate-600"}`}
                >
                  <CalendarIcon size={20} /> Calendar View
                </button>
                <button 
                  onClick={() => {
                    handleExport();
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors"
                >
                  <Download size={20} /> Export Excel
                </button>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="max-w-md mx-auto p-6 space-y-6 pb-24">
        {view === "dashboard" ? (
          <>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-slate-500 font-medium">Welcome back,</p>
                <h2 className="text-2xl font-bold text-slate-900">Daily Overview</h2>
              </div>
              <div className="text-right">
                <div className="relative inline-block">
                  <input 
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  />
                  <div className="bg-indigo-50 px-3 py-2 rounded-xl border border-indigo-100 flex items-center gap-2">
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">
                        {selectedDate === new Date().toISOString().split("T")[0] ? "Today" : "Selected Date"}
                      </p>
                      <p className="text-sm font-bold text-slate-700">
                        {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                    <ChevronRight size={16} className="text-indigo-300 rotate-90" />
                  </div>
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-24 bg-slate-200 animate-pulse rounded-2xl" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <MetricCard 
                  title="New Patients" 
                  value={stats.new_patients} 
                  icon={UserPlus} 
                  color="bg-emerald-500"
                  field="new_patients"
                  isEditing={isEditing}
                  stats={stats}
                  setStats={setStats}
                />
                <MetricCard 
                  title="Old Patients" 
                  value={stats.old_patients} 
                  icon={UserCheck} 
                  color="bg-blue-500"
                  field="old_patients"
                  isEditing={isEditing}
                  stats={stats}
                  setStats={setStats}
                />
                <MetricCard 
                  title="Total Patients" 
                  value={(Number(stats.new_patients) || 0) + (Number(stats.old_patients) || 0)} 
                  icon={Users} 
                  color="bg-indigo-500"
                  isEditable={false}
                  isEditing={isEditing}
                  stats={stats}
                  setStats={setStats}
                />
                <MetricCard 
                  title="Total Revenue" 
                  value={stats.revenue} 
                  icon={DollarSign} 
                  color="bg-amber-500"
                  field="revenue"
                  isEditing={isEditing}
                  stats={stats}
                  setStats={setStats}
                />
              </div>
            )}

            {isEditing && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-2 gap-4 pt-2"
              >
                <button 
                  onClick={handleCancel}
                  className="bg-slate-200 text-slate-700 py-4 rounded-2xl font-bold hover:bg-slate-300 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSave}
                  disabled={saveStatus === "saving"}
                  className="bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all disabled:opacity-50"
                >
                  {saveStatus === "saving" ? (
                    "Saving..."
                  ) : (
                    <>
                      <Save size={20} />
                      Save Changes
                    </>
                  )}
                </button>
              </motion.div>
            )}

            <div className="pt-4 space-y-4">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Monthly Overview ({format(currentMonth, "MMMM")})</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">New Patients</p>
                    <p className="text-lg font-bold text-slate-900">{monthStats.reduce((acc, curr) => acc + (Number(curr.new_patients) || 0), 0)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Old Patients</p>
                    <p className="text-lg font-bold text-slate-900">{monthStats.reduce((acc, curr) => acc + (Number(curr.old_patients) || 0), 0)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Patients</p>
                    <p className="text-lg font-bold text-indigo-600">
                      {monthStats.reduce((acc, curr) => acc + (Number(curr.new_patients) || 0) + (Number(curr.old_patients) || 0), 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Revenue</p>
                    <p className="text-lg font-bold text-emerald-600">${monthStats.reduce((acc, curr) => acc + (Number(curr.revenue) || 0), 0).toLocaleString()}</p>
                  </div>
                </div>
              </div>

              <button 
                onClick={handleExport}
                className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold shadow-lg shadow-slate-200 flex items-center justify-center gap-3 hover:bg-slate-800 transition-all active:scale-[0.98]"
              >
                <Download size={20} />
                Export Monthly Report (Excel)
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">Calendar</h2>
              <div className="flex items-center gap-2 bg-white rounded-xl shadow-sm border border-slate-100 p-1">
                <button 
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  className="p-2 hover:bg-slate-50 rounded-lg text-slate-600"
                >
                  <ChevronLeft size={20} />
                </button>
                <span className="px-3 font-bold text-slate-700 min-w-[120px] text-center">
                  {format(currentMonth, "MMMM yyyy")}
                </span>
                <button 
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  className="p-2 hover:bg-slate-50 rounded-lg text-slate-600"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="grid grid-cols-7 border-b border-slate-50">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                  <div key={day} className="py-3 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {(() => {
                  const monthStart = startOfMonth(currentMonth);
                  const monthEnd = endOfMonth(monthStart);
                  const startDate = startOfWeek(monthStart);
                  const endDate = endOfWeek(monthEnd);
                  const days = eachDayOfInterval({ start: startDate, end: endDate });

                  return days.map(day => {
                    const dateStr = format(day, "yyyy-MM-dd");
                    const dayStats = monthStats.find(s => s.date === dateStr);
                    const isSelected = isSameDay(day, parseISO(selectedDate));
                    const isCurrentMonth = isSameMonth(day, monthStart);

                    return (
                      <button
                        key={dateStr}
                        onClick={() => {
                          setSelectedDate(dateStr);
                          setView("dashboard");
                        }}
                        className={`relative h-20 border-r border-b border-slate-50 flex flex-col items-center justify-start p-2 transition-all hover:bg-indigo-50/50 ${!isCurrentMonth ? "bg-slate-50/30" : ""} ${isSelected ? "bg-indigo-50" : ""}`}
                      >
                        <span className={`text-sm font-bold ${isSelected ? "text-indigo-600" : isCurrentMonth ? "text-slate-700" : "text-slate-300"}`}>
                          {format(day, "d")}
                        </span>
                        {dayStats && (dayStats.total_patients > 0 || dayStats.revenue > 0) && (
                          <div className="mt-1 flex flex-col items-center gap-0.5">
                            {dayStats.total_patients > 0 && (
                              <div className="flex items-center gap-1 text-[8px] font-bold text-indigo-500 bg-indigo-50 px-1 rounded">
                                <Users size={8} /> {dayStats.total_patients}
                              </div>
                            )}
                            {dayStats.revenue > 0 && (
                              <div className="text-[8px] font-bold text-emerald-600 bg-emerald-50 px-1 rounded">
                                ${Math.round(dayStats.revenue)}
                              </div>
                            )}
                          </div>
                        )}
                        {isSelected && (
                          <motion.div 
                            layoutId="activeDay"
                            className="absolute bottom-1 w-1 h-1 bg-indigo-600 rounded-full"
                          />
                        )}
                      </button>
                    );
                  });
                })()}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Month New Patients</p>
                <p className="text-xl font-bold text-slate-900 mt-1">
                  {monthStats.reduce((acc, curr) => acc + (Number(curr.new_patients) || 0), 0)}
                </p>
              </div>
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Month Old Patients</p>
                <p className="text-xl font-bold text-slate-900 mt-1">
                  {monthStats.reduce((acc, curr) => acc + (Number(curr.old_patients) || 0), 0)}
                </p>
              </div>
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Month Total Patients</p>
                <p className="text-xl font-bold text-indigo-600 mt-1">
                  {monthStats.reduce((acc, curr) => acc + (Number(curr.new_patients) || 0) + (Number(curr.old_patients) || 0), 0)}
                </p>
              </div>
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Month Total Revenue</p>
                <p className="text-xl font-bold text-emerald-600 mt-1">
                  ${monthStats.reduce((acc, curr) => acc + (Number(curr.revenue) || 0), 0).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )}

        {saveStatus === "success" && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-emerald-600 text-white px-6 py-3 rounded-full shadow-xl flex items-center gap-2"
          >
            <Save size={18} />
            Changes saved successfully!
          </motion.div>
        )}
      </main>

      {/* Bottom Navigation (Android Style) */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-100 p-2 flex justify-around items-center md:hidden">
        <button 
          onClick={() => setView("dashboard")}
          className={`flex flex-col items-center p-2 ${view === "dashboard" ? "text-indigo-600" : "text-slate-400"}`}
        >
          <LayoutDashboard size={24} />
          <span className="text-[10px] font-bold mt-1 uppercase">Home</span>
        </button>
        <button 
          onClick={() => setView("calendar")}
          className={`flex flex-col items-center p-2 ${view === "calendar" ? "text-indigo-600" : "text-slate-400"}`}
        >
          <CalendarIcon size={24} />
          <span className="text-[10px] font-bold mt-1 uppercase">Calendar</span>
        </button>
        <button onClick={() => setIsMenuOpen(true)} className="flex flex-col items-center p-2 text-slate-400">
          <Menu size={24} />
          <span className="text-[10px] font-bold mt-1 uppercase">Menu</span>
        </button>
      </div>
    </div>
  );
}

const MetricCard = ({ 
  title, 
  value, 
  icon: Icon, 
  color, 
  field,
  isEditable = true,
  isEditing,
  stats,
  setStats
}: { 
  title: string; 
  value: number; 
  icon: any; 
  color: string;
  field?: keyof Stats;
  isEditable?: boolean;
  isEditing: boolean;
  stats: Stats;
  setStats: React.Dispatch<React.SetStateAction<Stats>>;
}) => {
  const displayValue = isNaN(value) ? 0 : value;
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex flex-col items-center text-center gap-3"
    >
      <div className={`p-4 rounded-2xl ${color} bg-opacity-10 text-${color.split('-')[1]}-600`}>
        <Icon size={32} />
      </div>
      <div className="w-full">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{title}</p>
        {isEditing && isEditable && field ? (
          <input
            type="number"
            value={stats[field]}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const val = e.target.value === "" ? 0 : Number(e.target.value);
              setStats(prev => ({ ...prev, [field]: val }));
            }}
            className="text-xl font-bold text-slate-900 w-full bg-slate-50 rounded px-2 py-1 mt-1 outline-none focus:ring-2 focus:ring-indigo-500 text-center"
          />
        ) : (
          <p className="text-xl font-bold text-slate-900 mt-1">
            {field === "revenue" ? `$${displayValue.toLocaleString()}` : displayValue}
          </p>
        )}
      </div>
    </motion.div>
  );
};
