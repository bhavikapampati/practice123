import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ChevronRight, ArrowLeft, LogOut } from 'lucide-react';

import { supabase } from '../supabaseClient';

const CATEGORIES = [
    { id: 'system_rules_process', name: 'System Rules and System Process', code: '012345' },
    { id: 'integration', name: 'Invitation', code: '123456' },
    { id: 'enrollment', name: 'Enrollment', code: '234567' },
    { id: 'i2c', name: 'I2C', code: '345678' },
    { id: 'followup', name: 'Powerful Followups', code: '456789' },
    { id: 'closures', name: 'Closings', code: '567890' },
    { id: 'objection_handling', name: 'Objection Handling', code: '678901' },
    { id: 'id_creation', name: 'ID Creation', code: '789012' },
];

const ADMIN_EMAIL = "admin@example.com";

export default function TrainingMenu() {
    const navigate = useNavigate();
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [passcode, setPasscode] = useState('');
    const [error, setError] = useState('');
    const [isAdmin, setIsAdmin] = useState(false);

    React.useEffect(() => {
        const checkAdmin = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user?.email === ADMIN_EMAIL) {
                setIsAdmin(true);
            }
        };
        checkAdmin();
    }, []);

    const handleCategoryClick = (id: string) => {
        if (isAdmin) {
            navigate(`/training/${id}`);
            return;
        }
        setSelectedCategory(id);
        setPasscode('');
        setError('');
    };

    const handleCodeSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const category = CATEGORIES.find(c => c.id === selectedCategory);

        if (category && passcode === category.code) {
            navigate(`/training/${selectedCategory}`);
        } else {
            setError('Incorrect passcode. Please try again.');
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate('/login');
    };

    return (
        <div style={{ width: '100%', maxWidth: '1000px', margin: '0 auto', paddingBottom: '3rem' }}>
            <header style={{
                marginBottom: '3rem',
                padding: '1.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--glass-bg)',
                borderRadius: '0 0 16px 16px',
                borderBottom: '1px solid var(--glass-border)'
            }}>
                <button
                    onClick={() => navigate('/dashboard')}
                    className="glass-button"
                    style={{ width: 'auto', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                    <ArrowLeft size={20} /> Dashboard
                </button>

                <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Training Modules</h2>

                <button
                    onClick={handleLogout}
                    className="glass-button"
                    style={{ width: 'auto', padding: '0.6rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.3)', color: '#ef4444' }}
                >
                    <LogOut size={16} /> Logout
                </button>
            </header>

            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                <p style={{ color: 'var(--text-muted)' }}>Select a module to continue your learning journey.</p>
            </div>

            <div className="dashboard-grid">
                {CATEGORIES.map((cat) => (
                    <div
                        key={cat.id}
                        className="glass-panel"
                        onClick={() => handleCategoryClick(cat.id)}
                        style={{
                            padding: '2rem',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'transform 0.2s',
                            textAlign: 'center',
                            minHeight: '200px',
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid var(--glass-border)'
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-5px)';
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                        }}
                    >
                        <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>{cat.name}</h3>
                        <div style={{
                            background: 'var(--primary)',
                            borderRadius: '50%',
                            padding: '0.5rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <ChevronRight color="white" size={24} />
                        </div>
                    </div>
                ))}
            </div>

            {/* Passcode Modal */}
            {selectedCategory && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    background: 'rgba(0, 0, 0, 0.8)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                }} onClick={() => setSelectedCategory(null)}>
                    <div
                        className="glass-panel"
                        style={{ maxWidth: '400px', width: '90%', padding: '2rem' }}
                        onClick={e => e.stopPropagation()}
                    >
                        <h3 style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                            Enter Access Code
                        </h3>
                        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                            Enter the 6-digit code for <strong>{CATEGORIES.find(c => c.id === selectedCategory)?.name}</strong>
                        </p>

                        <form onSubmit={handleCodeSubmit}>
                            <div style={{ marginBottom: '1.5rem', position: 'relative' }}>
                                <Lock size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                <input
                                    type="text" // Using text to allow leading zeros easily if needed, but logic uses string comparison anyway
                                    placeholder="Enter Code"
                                    value={passcode}
                                    onChange={e => setPasscode(e.target.value)}
                                    className="glass-input"
                                    style={{ paddingLeft: '2.5rem', textAlign: 'center', letterSpacing: '2px', fontSize: '1.2rem' }}
                                    autoFocus
                                />
                            </div>

                            {error && (
                                <p style={{ color: '#ff6b6b', textAlign: 'center', marginBottom: '1rem' }}>{error}</p>
                            )}

                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <button
                                    type="button"
                                    className="glass-button"
                                    onClick={() => setSelectedCategory(null)}
                                    style={{ background: 'rgba(255,255,255,0.1)' }}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="glass-button">
                                    Unlock
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
