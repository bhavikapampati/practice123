import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';

export default function Signup() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        fullName: '',
        phone: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [error, setError] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        setLoading(true);
        const { error } = await supabase.auth.signUp({
            email: formData.email,
            password: formData.password,
            options: {
                data: {
                    full_name: formData.fullName,
                    phone_number: formData.phone,
                    password: formData.password, // Warning: Storing password in metadata/profiles is not recommended for production
                },
            },
        });

        if (error) {
            setError(error.message);
        } else {
            // Assuming "No email verification" setting is enabled in Supabase Dashboard
            alert('Signup successful! Redirecting to login...');
            navigate('/login');
        }
        setLoading(false);
    };

    return (
        <AuthLayout>
            <div className="glass-panel" style={{ maxWidth: '700px', width: '100%' }}>
                <h2>Create Account</h2>
                <p className="text-center" style={{ marginBottom: '2rem', color: 'var(--text-muted)' }}>Join our premium platform</p>

                {error && <div style={{ color: '#ff6b6b', marginBottom: '1rem', textAlign: 'center' }}>{error}</div>}

                <form onSubmit={handleSignup} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Full Name</label>
                        <input
                            type="text"
                            name="fullName"
                            className="glass-input"
                            placeholder="John Doe"
                            required
                            value={formData.fullName}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Mobile Number</label>
                        <input
                            type="tel"
                            name="phone"
                            className="glass-input"
                            placeholder="+1 234 567 890"
                            required
                            value={formData.phone}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Email ID</label>
                        <input
                            type="email"
                            name="email"
                            className="glass-input"
                            placeholder="john@example.com"
                            required
                            value={formData.email}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Password</label>
                        <input
                            type="password"
                            name="password"
                            className="glass-input"
                            placeholder="••••••••"
                            required
                            value={formData.password}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Confirm Password</label>
                        <input
                            type="password"
                            name="confirmPassword"
                            className="glass-input"
                            placeholder="••••••••"
                            required
                            value={formData.confirmPassword}
                            onChange={handleChange}
                        />
                    </div>

                    <button type="submit" className="glass-button" disabled={loading} style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
                        {loading ? 'Creating Account...' : 'Sign Up'}
                    </button>
                </form>

                <div className="text-center" style={{ marginTop: '1.5rem' }}>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        Already have an account? <Link to="/login" className="link">Login</Link>
                    </p>
                </div>
            </div>
        </AuthLayout>
    );
}
