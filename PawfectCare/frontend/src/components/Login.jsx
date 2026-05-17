import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaEnvelope, FaLock, FaPaw, FaCalendarCheck, FaCut } from 'react-icons/fa';
import toast, { Toaster } from 'react-hot-toast';
import API from '../api';
import './Auth.css';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        
        // Start a loading toast
        const toastId = toast.loading('Authenticating...');

        try {
            const res = await API.post('/auth/login', { email, password });
            
            // Store credentials
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('role', res.data.user.role);
            localStorage.setItem('userId', res.data.user.id);
            localStorage.setItem('username', res.data.user.username);
            localStorage.setItem('email', res.data.user.email);
            localStorage.setItem('createdAt', res.data.user.createdAt);
            
            // Show Success Message
            toast.success('Login successful! Redirecting...', { id: toastId });
            
            // Wait 1 second so the user can see the success message before redirecting
            setTimeout(() => {
                window.location.href = '/';
            }, 1000);
            
        } catch (error) { 
            // Show Error Message
            toast.error(error.response?.data?.error || 'Login failed. Please check your credentials.', { id: toastId }); 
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
                    <h2 style={{fontSize: '2rem', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--text-primary)'}}>Welcome Back</h2>
                    <p style={{color: 'var(--text-secondary)', margin: 0, fontSize: '0.95rem'}}>Sign in to PawfectCare</p>
                </div>
                
                <form onSubmit={handleLogin}>
                    <div className="input-group">
                        <label>Email Address</label>
                        <div className="input-wrapper">
                            <FaEnvelope className="input-icon" />
                            <input 
                                type="email" 
                                placeholder="Enter your email" 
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
                    
                    <button type="submit" className="btn-submit">Sign In</button>
                </form>
                
                <div className="auth-footer">
                    Don't have an account? <Link to="/signup">Sign up here</Link>
                </div>
            </div>
        </div>
    );
};

export default Login;