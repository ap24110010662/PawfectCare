import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaUser, FaEnvelope, FaLock, FaUserShield, FaKey, FaPaw, FaCut, FaCalendarCheck } from 'react-icons/fa';
import toast, { Toaster } from 'react-hot-toast';
import API from '../api';
import './Auth.css';

const Signup = () => {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('user');
    const [adminCode, setAdminCode] = useState('');
    const navigate = useNavigate();

    const handleSignup = async (e) => {
        e.preventDefault();
        
        // Start loading toast
        const toastId = toast.loading('Creating your account...');
        
        try {
            await API.post('/auth/signup', { username, email, password, role, adminCode });
            
            // Show Success Message
            toast.success('Registration successful! Redirecting to login...', { id: toastId });
            
            // Short delay to let the user see the success message
            setTimeout(() => {
                navigate('/login');
            }, 1500);
            
        } catch (error) { 
            // Show Error Message
            toast.error(error.response?.data?.error || 'Registration failed. Username or email may exist.', { id: toastId }); 
        }
    };

    return (
        <div className="auth-wrapper">
            <Toaster position="top-center" reverseOrder={false} />
            
            <div className="auth-card">
                <div style={{textAlign: 'center', marginBottom: '30px'}}>
                    <div style={{display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', borderRadius: '18px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-primary)', fontSize: '2rem', marginBottom: '20px'}}>
                        <FaPaw />
                    </div>
                    <h2 style={{fontSize: '2rem', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--text-primary)'}}>Join PawfectCare</h2>
                    <p style={{color: 'var(--text-secondary)', margin: 0, fontSize: '0.95rem'}}>Create your account in seconds</p>
                </div>
                
                <form onSubmit={handleSignup}>
                    <div className="input-group">
                        <label>Username</label>
                        <div className="input-wrapper">
                            <FaUser className="input-icon" />
                            <input 
                                type="text" 
                                placeholder="username" 
                                onChange={e => setUsername(e.target.value)} 
                                required 
                            />
                        </div>
                    </div>
                    
                    <div className="input-group">
                        <label>Email Address</label>
                        <div className="input-wrapper">
                            <FaEnvelope className="input-icon" />
                            <input 
                                type="email" 
                                placeholder="email@example.com" 
                                onChange={e => setEmail(e.target.value)} 
                                required 
                            />
                        </div>
                    </div>
                    
                    <div className="input-group">
                        <label>Password</label>
                        <div className="input-wrapper">
                            <FaLock className="input-icon" />
                            <input 
                                type="password" 
                                placeholder="••••••••" 
                                onChange={e => setPassword(e.target.value)} 
                                required 
                            />
                        </div>
                    </div>
                    
                    <div className="input-group">
                        <label>Account Role</label>
                        <div className="input-wrapper">
                            <FaUserShield className="input-icon" />
                            <select value={role} onChange={e => setRole(e.target.value)}>
                                <option value="user">Pet Owner (User)</option>
                                <option value="admin">Service Provider (Admin)</option>
                            </select>
                        </div>
                    </div>
                    
                    {role === 'admin' && (
                        <div className="input-group">
                            <label>Admin Secret Code</label>
                            <div className="input-wrapper">
                                <FaKey className="input-icon" />
                                <input 
                                    type="password" 
                                    placeholder="Enter admin code..." 
                                    onChange={e => setAdminCode(e.target.value)} 
                                    required 
                                />
                            </div>
                        </div>
                    )}
                    
                    <button type="submit" className="btn-submit">Create Account</button>
                </form>
                
                <div className="auth-footer">
                    Already have an account? <Link to="/login">Sign in here</Link>
                </div>
            </div>
        </div>
    );
};

export default Signup;