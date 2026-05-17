import React, { useEffect, useState, useMemo, useRef } from 'react';
import { FaHome, FaUserAlt, FaPlus, FaSignOutAlt, FaChartBar, FaUsers, FaClipboardList, FaPaw, FaCalendarCheck, FaCut, FaTrash, FaHourglassHalf, FaEdit, FaBell, FaStar, FaList, FaCalendarAlt } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import toast, { Toaster } from 'react-hot-toast';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import API from '../api';
import './Dashboard.css';

// Date Helper Functions
const isToday = (date) => {
    const today = new Date();
    return date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
};
const isYesterday = (date) => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return date.getDate() === yesterday.getDate() && date.getMonth() === yesterday.getMonth() && date.getFullYear() === yesterday.getFullYear();
};
const isTomorrow = (date) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return date.getDate() === tomorrow.getDate() && date.getMonth() === tomorrow.getMonth() && date.getFullYear() === tomorrow.getFullYear();
};

const getPetImage = (type) => {
    switch(type.toLowerCase()) {
        case 'dog': return 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=500&q=80';
        case 'cat': return 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=500&q=80';
        case 'bird': return 'https://images.unsplash.com/photo-1552728089-571ebd6a45cb?w=500&q=80';
        default: return 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=500&q=80';
    }
};

const Dashboard = () => {
    // Data States
    const [services, setServices] = useState([]);
    // States for custom confirm dialog
    const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, message: '', onConfirm: null });

    const [pets, setPets] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [usersList, setUsersList] = useState([]);
    const [stats, setStats] = useState({ totalUsers: 0, totalAppointments: 0, pendingAppointments: 0 });
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [appointmentTab, setAppointmentTab] = useState('upcoming');
    const [viewMode, setViewMode] = useState('list');
    const [reviewingApt, setReviewingApt] = useState(null);
    const [rating, setRating] = useState(5);
    const [reviewComment, setReviewComment] = useState('');
    const [aiRecommendation, setAiRecommendation] = useState(null);
    const notificationRef = useRef(null);

    // Form States
    const [serviceName, setServiceName] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [duration, setDuration] = useState('');
    const [targetAnimal, setTargetAnimal] = useState('All');
    const [petName, setPetName] = useState('');
    const [petType, setPetType] = useState('Dog');
    const [breed, setBreed] = useState('');
    const [age, setAge] = useState('');
    const [editingPetId, setEditingPetId] = useState(null);
    const [selectedPet, setSelectedPet] = useState('');
    const [selectedService, setSelectedService] = useState('');
    const [appointmentDate, setAppointmentDate] = useState('');

    // User Context
    const userRole = localStorage.getItem('role') || 'user';
    const username = localStorage.getItem('username') || 'Guest';
    const email = localStorage.getItem('email') || 'N/A';
    const userId = localStorage.getItem('userId');
    const [currentView, setCurrentView] = useState(userRole === 'admin' ? 'admin-home' : 'user-home');

    const fetchData = async () => {
        try {
            const servRes = await API.get('/services');
            setServices(servRes.data);
            const aptRes = await API.get('/appointments');
            setAppointments(aptRes.data);
            if (userRole === 'user') {
                const petRes = await API.get('/pets');
                setPets(petRes.data);
                const notifRes = await API.get('/notifications');
                setNotifications(notifRes.data);
            }
            if (userRole === 'admin') {
                const statRes = await API.get('/stats');
                setStats(statRes.data);
                const usersRes = await API.get('/users');
                setUsersList(usersRes.data);
            }
        } catch (error) { 
            console.error("Dashboard fetch error:", error);
            toast.error(error.response?.data?.error || "Error fetching data."); 
        }
    };

    useEffect(() => { fetchData(); }, []);

    useEffect(() => {
        const fetchRecommendation = async () => {
            if (!selectedPet) {
                setAiRecommendation(null);
                return;
            }
            try {
                const res = await API.get(`/pets/${selectedPet}/recommendation`);
                setAiRecommendation(res.data);
                
                if (res.data.serviceMatch) {
                    const match = services.find(s => s.serviceName.toLowerCase().includes(res.data.serviceMatch.toLowerCase()));
                    if (match) setSelectedService(match._id);
                }
            } catch (err) {
                console.error("Failed to fetch recommendation");
            }
        };
        fetchRecommendation();
    }, [selectedPet, services]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (notificationRef.current && !notificationRef.current.contains(event.target)) {
                setShowNotifications(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const addService = async (e) => {
        e.preventDefault();
        try {
            await API.post('/services', { serviceName, description, price, duration, targetAnimal });
            toast.success("Service added!");
            setServiceName(''); setDescription(''); setPrice(''); setDuration(''); setTargetAnimal('All');
            fetchData();
        } catch(e) { toast.error("Failed to add service"); }
    };

    const handlePetSubmit = async (e) => {
        e.preventDefault();
        if (editingPetId) {
            try {
                await API.put(`/pets/${editingPetId}`, { petName, petType, breed, age });
                toast.success("Pet details updated!");
                cancelPetEdit();
                fetchData();
            } catch(e) { toast.error("Failed to update pet"); }
        } else {
            try {
                await API.post('/pets', { petName, petType, breed, age });
                toast.success("Pet added!");
                setPetName(''); setBreed(''); setAge('');
                fetchData();
            } catch(e) { toast.error("Failed to add pet"); }
        }
    };

    const startPetEdit = (pet) => {
        setEditingPetId(pet._id); setPetName(pet.petName); setPetType(pet.petType); setBreed(pet.breed || ''); setAge(pet.age || '');
    };
    const cancelPetEdit = () => {
        setEditingPetId(null); setPetName(''); setPetType('Dog'); setBreed(''); setAge('');
    };

    const removePet = (id) => {
        setConfirmDialog({
            isOpen: true,
            message: "Remove this pet? All associated appointments will also be deleted.",
            onConfirm: async () => {
                try { await API.delete(`/pets/${id}`); toast.success("Pet removed!"); fetchData(); } 
                catch(e) { toast.error("Failed to remove pet."); }
            }
        });
    };

    const bookAppointment = async (e) => {
        e.preventDefault();
        try {
            await API.post('/appointments', { petId: selectedPet, serviceId: selectedService, appointmentDate });
            toast.success("Appointment booked!");
            setSelectedPet(''); setSelectedService(''); setAppointmentDate('');
            fetchData(); setCurrentView('user-appointments');
        } catch(e) { toast.error("Booking failed"); }
    };

    const updateAptStatus = async (id, status) => {
        try { await API.put(`/appointments/${id}/status`, { status }); toast.success("Status updated!"); fetchData(); } 
        catch(e) { toast.error("Status update failed"); }
    };

    const deleteAppointment = (id) => {
        setConfirmDialog({
            isOpen: true,
            message: "Delete this appointment request permanently?",
            onConfirm: async () => {
                try { await API.delete(`/appointments/${id}`); toast.success("Appointment removed!"); fetchData(); } 
                catch(e) { toast.error("Failed to delete appointment."); }
            }
        });
    };

    const cancelAppointmentByUser = (id) => {
        setConfirmDialog({
            isOpen: true,
            message: "Are you sure you want to cancel this appointment?",
            onConfirm: async () => {
                try { await API.put(`/appointments/${id}/status`, { status: 'Cancelled' }); toast.success("Appointment cancelled!"); fetchData(); } 
                catch(e) { toast.error("Failed to cancel appointment."); }
            }
        });
    };

    const markNotificationRead = async (id) => {
        try {
            await API.put(`/notifications/${id}/read`);
            setNotifications(notifications.map(n => n._id === id ? { ...n, isRead: true } : n));
        } catch(e) {}
    };

    const submitReview = async (e) => {
        e.preventDefault();
        try {
            await API.post('/reviews', { serviceId: reviewingApt.serviceId._id, rating, comment: reviewComment });
            toast.success("Review submitted! Thank you.");
            setReviewingApt(null); setRating(5); setReviewComment('');
        } catch(err) { toast.error("Failed to submit review"); }
    };

    const deleteService = (id) => {
        setConfirmDialog({
            isOpen: true,
            message: "Delete this service?",
            onConfirm: async () => {
                try { await API.delete(`/services/${id}`); toast.success("Deleted!"); fetchData(); } 
                catch(e) { toast.error("Failed to delete."); }
            }
        });
    };

    const deleteUser = (id) => {
        setConfirmDialog({
            isOpen: true,
            message: "Remove this user permanently?",
            onConfirm: async () => {
                try { await API.delete(`/users/${id}`); toast.success("User removed!"); fetchData(); } 
                catch(e) { toast.error("Failed to remove user."); }
            }
        });
    };

    const handleLogout = () => { localStorage.clear(); window.location.href = '/login'; };

    const todaysAppointmentsCount = useMemo(() => appointments.filter(a => isToday(new Date(a.appointmentDate))).length, [appointments]);
    const userStats = useMemo(() => ({
        totalPets: pets.length, totalAppointments: appointments.length,
        pendingAppointments: appointments.filter(a => a.status === 'Pending').length
    }), [appointments, pets]);

    const upcomingUserAppointments = useMemo(() => {
        const today = new Date();
        today.setHours(0,0,0,0);
        return appointments
            .filter(a => new Date(a.appointmentDate) >= today && (a.status === 'Pending' || a.status === 'Confirmed'))
            .sort((a, b) => new Date(a.appointmentDate) - new Date(b.appointmentDate))
            .slice(0, 3);
    }, [appointments]);

    const groupedAppointments = useMemo(() => {
        const groups = {};
        const filtered = appointments.filter(a => {
            if (userRole === 'admin') return true;
            if (appointmentTab === 'upcoming') return a.status === 'Pending' || a.status === 'Confirmed';
            if (appointmentTab === 'history') return a.status === 'Completed' || a.status === 'Cancelled';
            return true;
        });

        filtered.forEach(a => {
            const d = new Date(a.appointmentDate);
            let key = d.toLocaleDateString();
            if (isToday(d)) key = 'Today'; else if (isYesterday(d)) key = 'Yesterday'; else if (isTomorrow(d)) key = 'Tomorrow';
            if (!groups[key]) groups[key] = [];
            groups[key].push(a);
        });
        return groups;
    }, [appointments, appointmentTab, userRole]);

    // Recharts Data
    const chartData = useMemo(() => {
        if (userRole !== 'admin') return [];
        const counts = {};
        appointments.forEach(a => {
            const d = new Date(a.appointmentDate).toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
            counts[d] = (counts[d] || 0) + 1;
        });
        return Object.keys(counts).slice(-7).map(date => ({ date, bookings: counts[date] }));
    }, [appointments, userRole]);

    const pieData = useMemo(() => {
        if (userRole !== 'admin') return [];
        return [
            { name: 'Dogs', value: appointments.filter(a => a.petId?.petType === 'Dog').length || 1 },
            { name: 'Cats', value: appointments.filter(a => a.petId?.petType === 'Cat').length || 1 },
            { name: 'Other', value: appointments.filter(a => a.petId?.petType !== 'Dog' && a.petId?.petType !== 'Cat').length || 1 }
        ];
    }, [appointments, userRole]);
    const COLORS = ['#10b981', '#0ea5e9', '#f59e0b'];

    const containerVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4, staggerChildren: 0.1 } } };
    const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

    return (
        <div className="dashboard-layout">
            <div className="dashboard-background"></div>
            <Toaster position="top-center" toastOptions={{ style: { background: 'var(--glass-bg)', color: 'var(--text-primary)', backdropFilter: 'blur(10px)' } }} />
            
            <div className="sidebar glass-panel">
                <div className="sidebar-top">
                    <div className="sidebar-brand"><FaPaw style={{color: 'var(--accent-primary)', fontSize: '1.8rem'}}/> PawfectCare</div>
                    <div className="sidebar-nav">
                        {userRole === 'admin' ? (
                            <>
                                <button className={`nav-item ${currentView === 'admin-home' ? 'active' : ''}`} onClick={() => setCurrentView('admin-home')}><div className="nav-item-content"><FaChartBar /> Dashboard</div></button>
                                <button className={`nav-item ${currentView === 'admin-users' ? 'active' : ''}`} onClick={() => setCurrentView('admin-users')}><div className="nav-item-content"><FaUsers /> Manage Users</div></button>
                                <button className={`nav-item ${currentView === 'admin-services' ? 'active' : ''}`} onClick={() => setCurrentView('admin-services')}><div className="nav-item-content"><FaCut /> Manage Services</div></button>
                                <button className={`nav-item ${currentView === 'admin-appointments' ? 'active' : ''}`} onClick={() => setCurrentView('admin-appointments')}><div className="nav-item-content"><FaCalendarCheck /> Appointments</div>{todaysAppointmentsCount > 0 && <span className="count-badge">{todaysAppointmentsCount}</span>}</button>
                            </>
                        ) : (
                            <>
                                <button className={`nav-item ${currentView === 'user-home' ? 'active' : ''}`} onClick={() => setCurrentView('user-home')}><div className="nav-item-content"><FaHome /> Dashboard</div></button>
                                <button className={`nav-item ${currentView === 'user-pets' ? 'active' : ''}`} onClick={() => setCurrentView('user-pets')}><div className="nav-item-content"><FaPaw /> My Pets</div></button>
                                <button className={`nav-item ${currentView === 'user-book' ? 'active' : ''}`} onClick={() => setCurrentView('user-book')}><div className="nav-item-content"><FaPlus /> Book Service</div></button>
                                <button className={`nav-item ${currentView === 'user-appointments' ? 'active' : ''}`} onClick={() => setCurrentView('user-appointments')}><div className="nav-item-content"><FaCalendarCheck /> Appointments</div>{todaysAppointmentsCount > 0 && <span className="count-badge">{todaysAppointmentsCount}</span>}</button>
                            </>
                        )}
                        <button className={`nav-item ${currentView === 'profile' ? 'active' : ''}`} onClick={() => setCurrentView('profile')}><div className="nav-item-content"><FaUserAlt /> My Profile</div></button>
                    </div>
                </div>
                <div className="sidebar-bottom">
                    <button onClick={handleLogout} className="btn-logout"><FaSignOutAlt /> Sign Out</button>
                </div>
            </div>

            <div className="main-wrapper" style={{ position: 'relative', zIndex: 10 }}>
                <div className="top-header glass-panel" style={{ position: 'relative', zIndex: 99999 }}>
                    <div className="header-title">
                        <h2>{currentView.includes('home') ? `Welcome, ${username}!` : (currentView === 'profile' ? 'My Profile' : currentView.split('-')[1].charAt(0).toUpperCase() + currentView.split('-')[1].slice(1))}</h2>
                        <p>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    </div>
                    <div className="header-actions" style={{display: 'flex', gap: '15px', alignItems: 'center'}}>
                        {userRole === 'user' && (
                            <div style={{position: 'relative', zIndex: 999999}} ref={notificationRef}>
                                <button className="icon-btn" onClick={() => setShowNotifications(!showNotifications)} style={{background: 'var(--glass-bg)', border: '1px solid var(--border-color)', borderRadius: '50%', padding: '10px', cursor: 'pointer', color: 'var(--text-primary)', position: 'relative'}}>
                                    <FaBell />
                                    {notifications.filter(n=>!n.isRead).length > 0 && <span style={{position: 'absolute', top: -5, right: -5, background: 'var(--status-cancelled-text)', color: 'white', fontSize: '0.7rem', width: '18px', height: '18px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{notifications.filter(n=>!n.isRead).length}</span>}
                                </button>
                                {showNotifications && (
                                    <div className="glass-panel" style={{position: 'absolute', top: '50px', right: 0, width: '300px', zIndex: 999999, maxHeight: '400px', overflowY: 'auto', padding: '15px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)'}}>
                                        <h3 style={{marginBottom: '10px', fontSize: '1.1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px'}}>Notifications</h3>
                                        {notifications.length === 0 ? <p style={{color: 'var(--text-secondary)'}}>No notifications.</p> : notifications.map(n => (
                                            <div key={n._id} onClick={() => !n.isRead && markNotificationRead(n._id)} style={{padding: '10px', marginBottom: '8px', background: n.isRead ? 'transparent' : 'rgba(16, 185, 129, 0.1)', borderLeft: n.isRead ? '3px solid transparent' : '3px solid var(--accent-primary)', borderRadius: '4px', cursor: n.isRead ? 'default' : 'pointer', transition: 'all 0.2s ease'}}>
                                                <p style={{fontSize: '0.9rem', margin: 0, opacity: n.isRead ? 0.7 : 1}}>{n.message}</p>
                                                <small style={{color: 'var(--text-muted)', fontSize: '0.75rem'}}>{new Date(n.createdAt).toLocaleDateString()}</small>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                        <div className="user-info" style={{margin:0}}>
                            <div className="user-details" style={{textAlign: 'right', display: 'none'}}><h4 className="hide-mobile">{username}</h4></div>
                            <div className="user-avatar">{username.charAt(0).toUpperCase()}</div>
                        </div>
                    </div>
                </div>

                <div className="main-content" style={{ position: 'relative', zIndex: 1 }}>
                    <AnimatePresence mode="wait">
                        <motion.div key={currentView} variants={containerVariants} initial="hidden" animate="visible" exit={{ opacity: 0, y: -20, transition: { duration: 0.2 } }} style={{ position: 'relative', zIndex: 1 }}>
                            
                            {/* ADMIN: HOME */}
                            {currentView === 'admin-home' && (
                                <>
                                    <div className="stats-grid">
                                        <motion.div variants={itemVariants} className="stat-card glass-panel hover-3d"><div className="stat-icon-wrapper stat-icon-primary"><FaUsers /></div><div className="stat-info"><h3>Total Users</h3><p>{stats.totalUsers}</p></div></motion.div>
                                        <motion.div variants={itemVariants} className="stat-card glass-panel hover-3d"><div className="stat-icon-wrapper stat-icon-primary"><FaClipboardList /></div><div className="stat-info"><h3>Total Appointments</h3><p>{stats.totalAppointments}</p></div></motion.div>
                                        <motion.div variants={itemVariants} className="stat-card glass-panel hover-3d"><div className="stat-icon-wrapper stat-icon-warning"><FaHourglassHalf /></div><div className="stat-info"><h3>Pending Requests</h3><p>{stats.pendingAppointments}</p></div></motion.div>
                                    </div>
                                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px', marginBottom: '40px'}}>
                                        <motion.div variants={itemVariants} className="glass-panel hover-3d" style={{padding: '20px'}}>
                                            <h3 style={{marginBottom: '20px', color: 'var(--text-secondary)'}}>Appointments Trend</h3>
                                            <div style={{width: '100%', height: '250px'}}>
                                                <ResponsiveContainer>
                                                    <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                                        <defs>
                                                            <linearGradient id="colorBookings" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.8}/>
                                                                <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0}/>
                                                            </linearGradient>
                                                        </defs>
                                                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                                                        <XAxis dataKey="date" stroke="var(--text-muted)" />
                                                        <YAxis stroke="var(--text-muted)" allowDecimals={false} />
                                                        <RechartsTooltip contentStyle={{backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px'}} itemStyle={{color: 'var(--accent-primary)'}} />
                                                        <Area type="monotone" dataKey="bookings" stroke="var(--accent-primary)" fillOpacity={1} fill="url(#colorBookings)" />
                                                    </AreaChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </motion.div>
                                        <motion.div variants={itemVariants} className="glass-panel hover-3d" style={{padding: '20px'}}>
                                            <h3 style={{marginBottom: '20px', color: 'var(--text-secondary)'}}>Pet Distribution</h3>
                                            <div style={{width: '100%', height: '250px'}}>
                                                <ResponsiveContainer>
                                                    <PieChart>
                                                        <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                                            {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                                        </Pie>
                                                        <RechartsTooltip contentStyle={{backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px'}} />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                                <div style={{display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '10px'}}>
                                                    {pieData.map((entry, index) => (
                                                        <div key={entry.name} style={{display: 'flex', alignItems: 'center', gap: '5px'}}>
                                                            <div style={{width: '12px', height: '12px', borderRadius: '50%', backgroundColor: COLORS[index]}}></div>
                                                            <span style={{color: 'var(--text-secondary)', fontSize: '0.9rem'}}>{entry.name} ({entry.value})</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </motion.div>
                                    </div>
                                </>
                            )}

                            {/* ADMIN: USERS */}
                            {currentView === 'admin-users' && (
                                <div className="table-container glass-panel">
                                    <table className="data-table">
                                        <thead><tr><th>Username</th><th>Email</th><th>Role</th><th>Joined</th><th>Action</th></tr></thead>
                                        <tbody>
                                            {usersList.map(u => (
                                                <tr key={u._id}><td><strong>{u.username}</strong></td><td>{u.email}</td><td><span className={`status-badge status-${u.role === 'admin' ? 'Cancelled' : 'Confirmed'}`}>{u.role}</span></td><td>{new Date(u.createdAt).toLocaleDateString()}</td><td><button className="icon-btn delete" onClick={() => deleteUser(u._id)} disabled={u._id === userId} style={{opacity: u._id === userId ? 0.3 : 1}}><FaTrash/></button></td></tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* ADMIN: SERVICES */}
                            {currentView === 'admin-services' && (
                                <>
                                    <div className="submit-form glass-panel">
                                        <form onSubmit={addService}>
                                            <div className="input-group">
                                                <input type="text" value={serviceName} onChange={e=>setServiceName(e.target.value)} placeholder="Service Name" className="input-field" required/>
                                                <input type="text" value={price} onChange={e=>setPrice(e.target.value)} placeholder="Price (e.g. ₹500)" className="input-field" required/>
                                                <input type="text" value={duration} onChange={e=>setDuration(e.target.value)} placeholder="Duration" className="input-field" required/>
                                            </div>
                                            <div className="input-group" style={{display: 'flex', gap: '15px'}}>
                                                <input type="text" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Description" className="input-field" style={{flex: 2}} required/>
                                                <select value={targetAnimal} onChange={e=>setTargetAnimal(e.target.value)} className="input-field" style={{flex: 1}}>
                                                    <option value="All">All Animals</option>
                                                    <option value="Dog">Dog</option>
                                                    <option value="Cat">Cat</option>
                                                    <option value="Bird">Bird</option>
                                                    <option value="Other">Other</option>
                                                </select>
                                            </div>
                                            <button type="submit" className="btn-primary">Add Service</button>
                                        </form>
                                    </div>
                                    <div className="table-container glass-panel">
                                        <table className="data-table">
                                            <thead><tr><th>Service</th><th>Target</th><th>Description</th><th>Price</th><th>Duration</th><th>Action</th></tr></thead>
                                            <tbody>
                                                {services.map(s => <tr key={s._id}><td><strong>{s.serviceName}</strong></td><td><span className="pet-type-badge" style={{position:'static', padding:'4px 8px', fontSize:'0.7rem', display:'inline-block'}}>{s.targetAnimal || 'All'}</span></td><td>{s.description}</td><td>{s.price}</td><td>{s.duration}</td><td><button className="icon-btn delete" onClick={()=>deleteService(s._id)}><FaTrash/></button></td></tr>)}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}

                            {/* USER: HOME */}
                            {currentView === 'user-home' && (
                                <div style={{display: 'flex', flexDirection: 'column', gap: '30px'}}>
                                    
                                    {/* Grooming Tip Banner */}
                                    <motion.div variants={itemVariants} className="glass-panel hover-3d" style={{padding: '20px', borderRadius: '16px', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(30, 41, 59, 0.8) 100%)', borderLeft: '4px solid var(--accent-primary)', display: 'flex', gap: '20px', alignItems: 'center'}}>
                                        <div style={{fontSize: '2.5rem'}}>💡</div>
                                        <div>
                                            <h3 style={{margin: '0 0 5px 0', color: 'var(--text-primary)'}}>Daily Grooming Tip</h3>
                                            <p style={{margin: 0, color: 'var(--text-secondary)', fontSize: '0.95rem'}}>Regular brushing not only reduces shedding but also stimulates blood flow, keeping your pet's skin healthy and coat shiny!</p>
                                        </div>
                                    </motion.div>

                                    {/* Main Dashboard Grid */}
                                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '25px'}}>
                                        
                                        {/* Upcoming Appointments Widget */}
                                        <motion.div variants={itemVariants} className="glass-panel" style={{padding: '25px', borderRadius: '16px'}}>
                                            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
                                                <h3 style={{margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px'}}><FaCalendarCheck color="var(--accent-primary)"/> Upcoming Appointments</h3>
                                                {upcomingUserAppointments.length > 0 && <button onClick={() => setCurrentView('user-appointments')} className="btn-logout" style={{padding: '5px 12px', fontSize: '0.8rem', width: 'auto'}}>View All</button>}
                                            </div>
                                            
                                            {upcomingUserAppointments.length > 0 ? (
                                                <div style={{display: 'flex', flexDirection: 'column', gap: '15px'}}>
                                                    {upcomingUserAppointments.map(apt => (
                                                        <div key={apt._id} className="hover-3d" style={{background: 'rgba(255,255,255,0.03)', padding: '15px', borderRadius: '12px', border: '1px solid var(--border-color)'}}>
                                                            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '10px'}}>
                                                                <strong style={{color: 'var(--text-primary)'}}>{apt.petId?.petName || 'Unknown Pet'}</strong>
                                                                <span className={`status-badge status-${apt.status}`}>{apt.status}</span>
                                                            </div>
                                                            <div style={{fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '5px'}}>
                                                                <span><FaCut style={{color: 'var(--accent-primary)'}}/> {apt.serviceId?.serviceName || 'Unknown Service'}</span>
                                                                <span><FaHourglassHalf style={{color: 'var(--accent-primary)'}}/> {new Date(apt.appointmentDate).toLocaleString([], {weekday:'short', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'})}</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div style={{textAlign: 'center', padding: '40px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px dashed var(--border-color)'}}>
                                                    <div style={{fontSize: '3rem', color: 'var(--text-muted)', marginBottom: '15px'}}><FaCalendarCheck /></div>
                                                    <h4 style={{color: 'var(--text-secondary)', marginBottom: '10px'}}>No upcoming appointments</h4>
                                                    <button onClick={() => setCurrentView('user-book')} className="btn-primary" style={{padding: '10px 20px', display: 'inline-block', width: 'auto'}}>Book Now</button>
                                                </div>
                                            )}
                                        </motion.div>

                                        {/* My Pets Quick Glance */}
                                        <motion.div variants={itemVariants} className="glass-panel" style={{padding: '25px', borderRadius: '16px'}}>
                                            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
                                                <h3 style={{margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px'}}><FaPaw color="var(--accent-primary)"/> My Pets</h3>
                                                <button onClick={() => setCurrentView('user-pets')} className="btn-primary" style={{padding: '5px 12px', fontSize: '0.8rem', width: 'auto'}}><FaPlus/> Add Pet</button>
                                            </div>
                                            
                                            {pets.length > 0 ? (
                                                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px'}}>
                                                    {pets.slice(0, 4).map(p => (
                                                        <div key={p._id} className="hover-3d" style={{background: 'rgba(255,255,255,0.03)', padding: '15px', borderRadius: '12px', border: '1px solid var(--border-color)', textAlign: 'center'}}>
                                                            <img src={getPetImage(p.petType)} alt={p.petName} style={{width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--accent-primary)', marginBottom: '10px'}}/>
                                                            <h4 style={{margin: '0 0 5px 0', color: 'var(--text-primary)', fontSize: '1rem'}}>{p.petName}</h4>
                                                            <span style={{fontSize: '0.75rem', background: 'var(--bg-tertiary)', padding: '2px 8px', borderRadius: '10px', color: 'var(--text-secondary)'}}>{p.petType}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div style={{textAlign: 'center', padding: '40px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px dashed var(--border-color)'}}>
                                                    <div style={{fontSize: '3rem', color: 'var(--text-muted)', marginBottom: '15px'}}><FaPaw /></div>
                                                    <h4 style={{color: 'var(--text-secondary)', marginBottom: '10px'}}>You haven't added any pets yet</h4>
                                                    <button onClick={() => setCurrentView('user-pets')} className="btn-primary" style={{padding: '10px 20px', display: 'inline-block', width: 'auto'}}>Add Your First Pet</button>
                                                </div>
                                            )}
                                        </motion.div>
                                    </div>
                                </div>
                            )}

                            {/* USER: PETS */}
                            {currentView === 'user-pets' && (
                                <>
                                    <div className="submit-form glass-panel">
                                        <form onSubmit={handlePetSubmit}>
                                            <div className="input-group">
                                                <input type="text" value={petName} onChange={e=>setPetName(e.target.value)} placeholder="Pet Name" className="input-field" required/>
                                                <select value={petType} onChange={e=>setPetType(e.target.value)} className="input-field">
                                                    <option value="Dog">Dog</option><option value="Cat">Cat</option><option value="Bird">Bird</option><option value="Other">Other</option>
                                                </select>
                                            </div>
                                            <div className="input-group">
                                                <input type="text" value={breed} onChange={e=>setBreed(e.target.value)} placeholder="Breed (Optional)" className="input-field"/>
                                                <input type="number" value={age} onChange={e=>setAge(e.target.value)} placeholder="Age" className="input-field"/>
                                            </div>
                                            <div style={{display: 'flex', gap: '10px'}}>
                                                <button type="submit" className="btn-primary">{editingPetId ? "Update Pet" : "Add Pet"}</button>
                                                {editingPetId && <button type="button" onClick={cancelPetEdit} className="btn-logout" style={{width: 'auto'}}>Cancel</button>}
                                            </div>
                                        </form>
                                    </div>
                                    <div className="pets-grid">
                                        {pets.map(p => (
                                            <motion.div variants={itemVariants} key={p._id} className="pet-card glass-panel hover-3d">
                                                <div className="pet-type-badge">{p.petType}</div>
                                                <div className="pet-image-wrapper"><img src={getPetImage(p.petType)} alt={p.petType} /></div>
                                                <div className="pet-info">
                                                    <h3>{p.petName}</h3>
                                                    <div className="pet-details"><span><strong>Breed:</strong> {p.breed || '-'}</span><span><strong>Age:</strong> {p.age ? `${p.age}y` : '-'}</span></div>
                                                    
                                                    {/* Pet Health Score UI */}
                                                    <div style={{display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px', padding: '10px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px'}}>
                                                        <div style={{width: '40px', height: '40px', borderRadius: '50%', background: `conic-gradient(var(--accent-primary) ${Math.random() * 40 + 60}%, var(--bg-tertiary) 0)`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                                                            <div style={{width: '32px', height: '32px', background: 'var(--bg-secondary)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 'bold'}}>{Math.floor(Math.random() * 40 + 60)}</div>
                                                        </div>
                                                        <div style={{flex: 1}}>
                                                            <div style={{fontSize: '0.8rem', color: 'var(--text-secondary)'}}>Health Score</div>
                                                            <div style={{fontSize: '0.7rem', color: 'var(--accent-primary)'}}>Optimal Condition</div>
                                                        </div>
                                                    </div>

                                                    <div className="pet-actions">
                                                        <button className="icon-btn edit" onClick={() => startPetEdit(p)}><FaEdit/></button>
                                                        <button className="icon-btn delete" onClick={() => removePet(p._id)}><FaTrash/></button>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                </>
                            )}

                            {/* USER: BOOK */}
                            {currentView === 'user-book' && (
                                <div className="submit-form glass-panel">
                                    {pets.length === 0 ? (
                                        <p style={{color: 'var(--text-secondary)'}}>Please add a pet first in the "My Pets" tab before booking.</p>
                                    ) : (
                                        <form onSubmit={bookAppointment}>
                                            <div className="input-group">
                                                <select value={selectedPet} onChange={e=>setSelectedPet(e.target.value)} className="input-field" required>
                                                    <option value="" disabled>1. Select Pet</option>
                                                    {pets.map(p => <option key={p._id} value={p._id}>{p.petName} ({p.petType})</option>)}
                                                </select>
                                            </div>
                                            
                                            {selectedPet && (
                                                <div style={{marginBottom: '20px'}}>
                                                    <label style={{display: 'block', marginBottom: '15px', color: 'var(--text-secondary)', fontWeight: 'bold'}}>2. Select Service Package</label>
                                                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px'}}>
                                                        {services.filter(s => {
                                                            const pet = pets.find(p => p._id === selectedPet);
                                                            if (!pet) return false;
                                                            return s.targetAnimal === 'All' || s.targetAnimal === pet.petType;
                                                        }).map(s => (
                                                            <div key={s._id} onClick={() => setSelectedService(s._id)} className={`glass-panel glow-border hover-3d ${selectedService === s._id ? 'active' : ''}`} style={{padding: '20px', cursor: 'pointer', border: selectedService === s._id ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)', position: 'relative', overflow: 'hidden'}}>
                                                                {selectedService === s._id && <div style={{position: 'absolute', top: 0, right: 0, background: 'var(--accent-primary)', color: 'white', padding: '2px 10px', borderBottomLeftRadius: '8px', fontSize: '0.7rem', fontWeight: 'bold'}}>SELECTED</div>}
                                                                <h4 style={{color: 'var(--text-primary)', margin: '0 0 10px 0', fontSize: '1.1rem'}}>{s.serviceName}</h4>
                                                                <p style={{fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 15px 0', minHeight: '40px'}}>{s.description}</p>
                                                                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '15px'}}>
                                                                    <span style={{fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--accent-primary)'}}>{s.price}</span>
                                                                    <span style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}><FaHourglassHalf/> {s.duration}</span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            <div className="input-group">
                                                <input type="datetime-local" value={appointmentDate} onChange={e=>setAppointmentDate(e.target.value)} className="input-field" required/>
                                            </div>
                                            
                                            {aiRecommendation && (
                                                <motion.div initial={{opacity:0, y:-10}} animate={{opacity:1, y:0}} style={{background: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--accent-primary)', padding: '15px', borderRadius: '12px', marginBottom: '20px', display: 'flex', alignItems: 'flex-start', gap: '10px'}}>
                                                    <span style={{fontSize: '1.5rem'}}>✨</span>
                                                    <div>
                                                        <h4 style={{color: 'var(--accent-primary)', margin: '0 0 5px 0'}}>AI Recommendation</h4>
                                                        <p style={{margin: 0, fontSize: '0.95rem', color: 'var(--text-secondary)'}}>{aiRecommendation.recommendation}</p>
                                                    </div>
                                                </motion.div>
                                            )}

                                            <button type="submit" className="btn-primary">Confirm Booking</button>
                                        </form>
                                    )}
                                </div>
                            )}

                            {/* SHARED: APPOINTMENTS */}
                            {(currentView === 'user-appointments' || currentView === 'admin-appointments') && (
                                <>
                                    {userRole === 'user' && (
                                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px'}}>
                                            <div className="tab-buttons" style={{display: 'flex', gap: '10px', background: 'var(--glass-bg)', padding: '5px', borderRadius: '12px'}}>
                                                <button onClick={() => setAppointmentTab('upcoming')} style={{padding: '10px 20px', borderRadius: '8px', border: 'none', background: appointmentTab === 'upcoming' ? 'var(--accent-primary)' : 'transparent', color: appointmentTab === 'upcoming' ? '#fff' : 'var(--text-primary)', cursor: 'pointer', fontWeight: 600}}>Upcoming</button>
                                                <button onClick={() => setAppointmentTab('history')} style={{padding: '10px 20px', borderRadius: '8px', border: 'none', background: appointmentTab === 'history' ? 'var(--accent-primary)' : 'transparent', color: appointmentTab === 'history' ? '#fff' : 'var(--text-primary)', cursor: 'pointer', fontWeight: 600}}>History</button>
                                            </div>
                                            <div className="view-toggle" style={{display: 'flex', gap: '10px'}}>
                                                <button onClick={() => setViewMode('list')} className="icon-btn" style={{background: viewMode === 'list' ? 'var(--accent-primary)' : 'var(--glass-bg)', color: viewMode === 'list' ? '#fff' : 'var(--text-primary)'}}><FaList/></button>
                                                <button onClick={() => setViewMode('calendar')} className="icon-btn" style={{background: viewMode === 'calendar' ? 'var(--accent-primary)' : 'var(--glass-bg)', color: viewMode === 'calendar' ? '#fff' : 'var(--text-primary)'}}><FaCalendarAlt/></button>
                                            </div>
                                        </div>
                                    )}

                                    {reviewingApt && (
                                        <motion.div initial={{opacity: 0}} animate={{opacity: 1}} className="submit-form glass-panel" style={{marginBottom: '20px', border: '2px solid var(--accent-primary)'}}>
                                            <h3>Leave a Review for {reviewingApt.serviceId?.serviceName}</h3>
                                            <form onSubmit={submitReview} style={{marginTop: '15px'}}>
                                                <div className="input-group">
                                                    <label style={{display:'block', marginBottom:'8px'}}>Rating (1-5)</label>
                                                    <select value={rating} onChange={e=>setRating(e.target.value)} className="input-field" required>
                                                        <option value="5">⭐⭐⭐⭐⭐ - Excellent</option>
                                                        <option value="4">⭐⭐⭐⭐ - Good</option>
                                                        <option value="3">⭐⭐⭐ - Average</option>
                                                        <option value="2">⭐⭐ - Poor</option>
                                                        <option value="1">⭐ - Terrible</option>
                                                    </select>
                                                </div>
                                                <div className="input-group">
                                                    <textarea value={reviewComment} onChange={e=>setReviewComment(e.target.value)} placeholder="Write your experience here..." className="input-field" rows="3" required></textarea>
                                                </div>
                                                <div style={{display: 'flex', gap: '10px'}}>
                                                    <button type="submit" className="btn-primary">Submit Review</button>
                                                    <button type="button" onClick={() => setReviewingApt(null)} className="btn-logout" style={{width: 'auto'}}>Cancel</button>
                                                </div>
                                            </form>
                                        </motion.div>
                                    )}

                                    {viewMode === 'calendar' ? (
                                        <div className="glass-panel" style={{padding: '20px'}}>
                                            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '15px'}}>
                                                {appointments.filter(a => appointmentTab === 'upcoming' ? (a.status === 'Pending' || a.status === 'Confirmed') : (a.status === 'Completed' || a.status === 'Cancelled')).map(a => (
                                                    <div key={a._id} style={{padding: '15px', background: 'var(--bg-tertiary)', borderRadius: '12px', borderLeft: `4px solid var(--accent-primary)`}}>
                                                        <h4 style={{margin: '0 0 10px 0', fontSize: '1.1rem'}}>{new Date(a.appointmentDate).toLocaleDateString(undefined, {weekday: 'short', month: 'short', day: 'numeric'})}</h4>
                                                        <p style={{margin: '0 0 5px 0', fontSize: '0.9rem'}}><strong>Time:</strong> {new Date(a.appointmentDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                                                        <p style={{margin: '0 0 5px 0', fontSize: '0.9rem'}}><strong>Pet:</strong> {a.petId?.petName}</p>
                                                        <p style={{margin: '0 0 10px 0', fontSize: '0.9rem'}}><strong>Service:</strong> {a.serviceId?.serviceName}</p>
                                                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px'}}>
                                                            <span className={`status-badge status-${a.status}`} style={{display: 'inline-block'}}>{a.status}</span>
                                                            {userRole === 'user' && (a.status === 'Pending' || a.status === 'Confirmed') && (
                                                                <button onClick={() => cancelAppointmentByUser(a._id)} style={{background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', transition: 'all 0.2s'}} onMouseOver={(e) => {e.currentTarget.style.background = '#ef4444'; e.currentTarget.style.color = '#fff'}} onMouseOut={(e) => {e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#ef4444'}}>Cancel</button>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                                {Object.keys(groupedAppointments).length === 0 && <p>No appointments to display.</p>}
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                    {Object.keys(groupedAppointments).length === 0 ? (
                                        <p style={{color: 'var(--text-secondary)'}}>No appointments found.</p>
                                    ) : (
                                        Object.keys(groupedAppointments).map(dateKey => (
                                            <motion.div variants={itemVariants} key={dateKey}>
                                                <h3 className="group-header">
                                                    {dateKey === 'Today' && '📅 '} {dateKey === 'Tomorrow' && '🔜 '} {dateKey === 'Yesterday' && '⏪ '}
                                                    {dateKey}
                                                </h3>
                                                <div className="table-container glass-panel">
                                                    <table className="data-table">
                                                        <thead><tr>{userRole === 'admin' && <th>Customer</th>}<th>Pet</th><th>Service</th><th>Time</th><th>Status/Action</th></tr></thead>
                                                        <tbody>
                                                            {groupedAppointments[dateKey].map(a => (
                                                                <tr key={a._id}>
                                                                    {userRole === 'admin' && <td><strong>{a.userId?.username}</strong></td>}
                                                                    <td><span style={{display: 'flex', alignItems: 'center', gap: '8px'}}><img src={getPetImage(a.petId?.petType || '')} style={{width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover'}} alt=""/> {a.petId?.petName}</span></td>
                                                                    <td>{a.serviceId?.serviceName} <span style={{color: 'var(--text-muted)', fontSize: '0.8rem'}}>(${a.serviceId?.price})</span></td>
                                                                    <td>{new Date(a.appointmentDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                                                                    <td>
                                                                        {userRole === 'admin' ? (
                                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                                <select className={`status-badge status-${a.status}`} value={a.status} onChange={(e) => updateAptStatus(a._id, e.target.value)}>
                                                                                    <option value="Pending">Pending</option><option value="Confirmed">Confirmed</option><option value="Completed">Completed</option><option value="Cancelled">Cancelled</option>
                                                                                </select>
                                                                                <button className="icon-btn delete" onClick={() => deleteAppointment(a._id)}><FaTrash/></button>
                                                                            </div>
                                                                        ) : (
                                                                            <div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                                                                                <span className={`status-badge status-${a.status}`}>{a.status}</span>
                                                                                {a.status === 'Completed' && (
                                                                                    <button onClick={() => setReviewingApt(a)} style={{background: 'var(--accent-secondary)', border: 'none', padding: '6px 12px', borderRadius: '6px', color: '#fff', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '5px'}}><FaStar/> Review</button>
                                                                                )}
                                                                                {(a.status === 'Pending' || a.status === 'Confirmed') && (
                                                                                    <button onClick={() => cancelAppointmentByUser(a._id)} style={{background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', transition: 'all 0.2s'}} onMouseOver={(e) => {e.currentTarget.style.background = '#ef4444'; e.currentTarget.style.color = '#fff'}} onMouseOut={(e) => {e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#ef4444'}}>Cancel</button>
                                                                                )}
                                                                            </div>
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </motion.div>
                                        ))
                                    )}
                                        </>
                                    )}
                                </>
                            )}

                            {/* PROFILE */}
                            {currentView === 'profile' && (
                                <motion.div variants={itemVariants} className="profile-box glass-panel">
                                    <div className="profile-header">
                                        <div className="profile-avatar-large">{username.charAt(0).toUpperCase()}</div>
                                        <div><h2>{username}</h2><p style={{color: 'var(--text-secondary)'}}>{email}</p></div>
                                    </div>
                                    <div className="info-row"><span className="info-label">Account Role</span><span className="info-value" style={{color: 'var(--accent-primary)', textTransform: 'uppercase'}}>{userRole}</span></div>
                                    <div className="info-row"><span className="info-label">Member Since</span><span className="info-value">{new Date(localStorage.getItem('createdAt') || new Date()).toLocaleDateString()}</span></div>
                                </motion.div>
                            )}

                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>

            <div className="bottom-nav">
                {userRole === 'admin' ? (
                    <>
                        <button className={`bottom-nav-item ${currentView === 'admin-home' ? 'active' : ''}`} onClick={() => setCurrentView('admin-home')}><FaChartBar /> <span>Dash</span></button>
                        <button className={`bottom-nav-item ${currentView === 'admin-appointments' ? 'active' : ''}`} onClick={() => setCurrentView('admin-appointments')}><FaCalendarCheck /> <span>Appts</span>{todaysAppointmentsCount > 0 && <span className="mobile-badge">{todaysAppointmentsCount}</span>}</button>
                        <button className={`bottom-nav-item ${currentView === 'admin-services' ? 'active' : ''}`} onClick={() => setCurrentView('admin-services')}><FaCut /> <span>Services</span></button>
                        <button className={`bottom-nav-item ${currentView === 'admin-users' ? 'active' : ''}`} onClick={() => setCurrentView('admin-users')}><FaUsers /> <span>Users</span></button>
                        <button className={`bottom-nav-item ${currentView === 'profile' ? 'active' : ''}`} onClick={() => setCurrentView('profile')}><FaUserAlt /> <span>Profile</span></button>
                    </>
                ) : (
                    <>
                        <button className={`bottom-nav-item ${currentView === 'user-home' ? 'active' : ''}`} onClick={() => setCurrentView('user-home')}><FaHome /> <span>Home</span></button>
                        <button className={`bottom-nav-item ${currentView === 'user-pets' ? 'active' : ''}`} onClick={() => setCurrentView('user-pets')}><FaPaw /> <span>Pets</span></button>
                        <button className={`bottom-nav-item ${currentView === 'user-book' ? 'active' : ''}`} onClick={() => setCurrentView('user-book')}><FaPlus /> <span>Book</span></button>
                        <button className={`bottom-nav-item ${currentView === 'user-appointments' ? 'active' : ''}`} onClick={() => setCurrentView('user-appointments')}><FaCalendarCheck /> <span>Appts</span>{todaysAppointmentsCount > 0 && <span className="mobile-badge">{todaysAppointmentsCount}</span>}</button>
                        <button className={`bottom-nav-item ${currentView === 'profile' ? 'active' : ''}`} onClick={() => setCurrentView('profile')}><FaUserAlt /> <span>Profile</span></button>
                    </>
                )}
            </div>

            {/* Custom Confirm Dialog */}
            <AnimatePresence>
                {confirmDialog.isOpen && (
                    <motion.div 
                        initial={{ opacity: 0 }} 
                        animate={{ opacity: 1 }} 
                        exit={{ opacity: 0 }} 
                        style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(10px)', zIndex: 9999999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
                    >
                        <motion.div 
                            initial={{ scale: 0.9, y: 20 }} 
                            animate={{ scale: 1, y: 0 }} 
                            exit={{ scale: 0.9, y: 20 }} 
                            className="glass-panel" 
                            style={{ padding: '30px', maxWidth: '400px', width: '100%', textAlign: 'center', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' }}
                        >
                            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', fontSize: '1.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                                <FaTrash />
                            </div>
                            <h3 style={{ fontSize: '1.4rem', marginBottom: '10px', color: 'var(--text-primary)' }}>Are you sure?</h3>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: '30px', fontSize: '0.95rem' }}>{confirmDialog.message}</p>
                            <div style={{ display: 'flex', gap: '15px' }}>
                                <button 
                                    onClick={() => setConfirmDialog({ isOpen: false, message: '', onConfirm: null })} 
                                    style={{ flex: 1, padding: '12px', background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '12px', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }}
                                    onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                                    onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={() => { confirmDialog.onConfirm(); setConfirmDialog({ isOpen: false, message: '', onConfirm: null }); }} 
                                    style={{ flex: 1, padding: '12px', background: '#ef4444', border: 'none', color: 'white', borderRadius: '12px', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s', boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)' }}
                                    onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                                    onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                                >
                                    Confirm
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Dashboard;