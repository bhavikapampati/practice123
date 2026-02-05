import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import { LogOut, Upload, Trash2, Youtube, Video, Plus, ExternalLink } from 'lucide-react';



interface VideoObject {
    id: string;
    title: string;
    url: string;
    created_at: string;
    category?: string;
}

// REPLACE WITH YOUR ACTUAL ADMIN EMAIL
const ADMIN_EMAIL = "admin@example.com";

export default function Dashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState<any>(null);

    const [videos, setVideos] = useState<VideoObject[]>([]);
    const [videoUrl, setVideoUrl] = useState('');
    const [videoTitle, setVideoTitle] = useState('');
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [uploadType, setUploadType] = useState<'youtube' | 'file'>('youtube');
    const [hasWatched, setHasWatched] = useState(false);



    const [addingVideo, setAddingVideo] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);

    // Filter videos to only show Dashboard category (or null/empty category for legacy)
    const dashboardVideos = videos.filter(v => !v.category || v.category === 'dashboard');

    useEffect(() => {
        const getSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                navigate('/login');
            } else {
                setUser(session.user);
                setIsAdmin(session.user.email === ADMIN_EMAIL);

                fetchVideos();
            }
        };
        getSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!session) {
                navigate('/login');
            } else {
                setUser(session?.user);
                setIsAdmin(session?.user.email === ADMIN_EMAIL);
            }
        });

        return () => subscription.unsubscribe();
    }, [navigate]);



    const fetchVideos = async () => {
        try {
            // Fetch YouTube Videos (Default 'dashboard' or no category)
            const { data: youtubeData, error: ytError } = await supabase
                .from('youtube_videos')
                .select('*')
                .or('category.eq.dashboard,category.is.null')
                .order('created_at', { ascending: true });

            if (ytError) console.error("Error fetching youtube videos:", ytError);

            // Fetch Uploaded Videos (Default 'dashboard' or no category)
            const { data: uploadedData, error: upError } = await supabase
                .from('videos')
                .select('*')
                .or('category.eq.dashboard,category.is.null');

            if (upError && upError.code !== '42P01') console.error("Error fetching uploaded videos:", upError);

            const combined = [
                ...(youtubeData || []).map((v: any) => ({ ...v, isYoutube: true })),
                ...(uploadedData || []).map((v: any) => ({ ...v, isYoutube: false }))
            ];

            // Sort combined
            combined.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

            setVideos(combined);
        } catch (error) {
            console.error("Error fetching videos:", error);
        }
    }

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate('/login');
    };

    const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setVideoFile(e.target.files[0]);
        }
    };

    const [uploadProgress, setUploadProgress] = useState(0);

    const handleAddVideo = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!videoTitle) {
            alert('Please provide a Video Title');
            return;
        }

        try {
            setAddingVideo(true);
            setUploadProgress(0);
            alert("Upload Started!");

            if (uploadType === 'youtube') {
                if (!videoUrl) {
                    alert('Please provide a YouTube URL');
                    return;
                }
                const { error } = await supabase.from('youtube_videos').insert([
                    { url: videoUrl, title: videoTitle, category: 'dashboard' }
                ]);
                if (error) throw error;
            } else {
                if (!videoFile) {
                    alert('Please select a video file to upload');
                    return;
                }

                // Simulate progress
                const progressInterval = setInterval(() => {
                    setUploadProgress(prev => (prev >= 90 ? prev : prev + 10));
                }, 500);

                const fileExt = videoFile.name.split('.').pop();
                const sanitizedTitle = videoTitle.replace(/[^a-zA-Z0-9 \-_]/g, '').trim();
                const fileName = `dashboard_${sanitizedTitle}_${Date.now()}.${fileExt}`;

                const { error: uploadError } = await supabase.storage.from('videos').upload(fileName, videoFile, {
                    cacheControl: '3600',
                    upsert: false
                });

                if (uploadError) throw uploadError;

                const { data } = supabase.storage.from('videos').getPublicUrl(fileName);

                const { error: dbErr } = await supabase.from('videos').insert([
                    { title: videoTitle, url: data.publicUrl, category: 'dashboard', storage_path: fileName }
                ]);

                if (dbErr) throw dbErr;

                clearInterval(progressInterval);
                setUploadProgress(100);
            }

            setVideoUrl('');
            setVideoTitle('');
            setVideoFile(null);
            await fetchVideos();
            alert('Video added successfully!');
        } catch (error: any) {
            alert(error.message);
        } finally {
            setAddingVideo(false);
            setUploadProgress(0);
        }
    };

    const handleDeleteVideo = async (id: string, title: string, isYoutube: boolean) => {
        if (!confirm(`Are you sure you want to delete video: ${title}?`)) return;

        try {
            const table = isYoutube ? 'youtube_videos' : 'videos';
            const { error } = await supabase.from(table).delete().eq('id', id);

            if (error) throw error;
            await fetchVideos();
        } catch (error: any) {
            console.error("Error deleting video:", error);
            alert(error.message);
        }
    };





    return (
        <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', paddingBottom: '3rem' }}>
            <header style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '3rem',
                padding: '1.5rem',
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                boxShadow: 'var(--glass-shadow)',
                borderRadius: '16px',
                backdropFilter: 'blur(12px)'
            }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: '1.8rem' }}>Resource Dashboard</h2>
                    <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                        {isAdmin ? 'Admin Mode' : 'Access your company documents'}
                    </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>



                    <div className="user-info-hide-mobile" style={{ textAlign: 'right' }}>
                        <span style={{ display: 'block', fontWeight: '600', fontSize: '0.9rem' }}>{isAdmin ? 'Admin 123' : (user?.user_metadata?.full_name || 'User')}</span>
                        <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{user?.email}</span>
                    </div>
                    <button onClick={handleLogout} className="glass-button" style={{ width: 'auto', padding: '0.6rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
                        <LogOut size={16} /> <span className="logout-text-hide-mobile">Logout</span>
                    </button>
                </div>
            </header>

            {/* Admin Upload Sections */}
            {isAdmin && (
                <>


                    {/* Video Upload Logic (Admin) */}
                    <div className="glass-panel" style={{ marginBottom: '3rem' }}>
                        <h3>Add Training Video</h3>
                        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                            Add a YouTube link or upload a video file directly.
                        </p>

                        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', justifyContent: 'center' }}>
                            <button
                                type="button"
                                onClick={() => setUploadType('youtube')}
                                className="glass-button"
                                style={{
                                    background: uploadType === 'youtube' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                                    opacity: uploadType === 'youtube' ? 1 : 0.7,
                                    width: 'auto'
                                }}
                            >
                                YouTube Link
                            </button>
                            <button
                                type="button"
                                onClick={() => setUploadType('file')}
                                className="glass-button"
                                style={{
                                    background: uploadType === 'file' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                                    opacity: uploadType === 'file' ? 1 : 0.7,
                                    width: 'auto'
                                }}
                            >
                                Upload File
                            </button>
                        </div>

                        <form onSubmit={handleAddVideo} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <input
                                    type="text"
                                    placeholder="Video Title"
                                    value={videoTitle}
                                    onChange={(e) => setVideoTitle(e.target.value)}
                                    style={{
                                        background: 'rgba(255,255,255,0.05)',
                                        border: '1px solid var(--glass-border)',
                                        padding: '0.8rem',
                                        borderRadius: '8px',
                                        color: 'white'
                                    }}
                                />

                                {uploadType === 'youtube' ? (
                                    <input
                                        type="text"
                                        placeholder="YouTube URL"
                                        value={videoUrl}
                                        onChange={(e) => setVideoUrl(e.target.value)}
                                        style={{
                                            background: 'rgba(255,255,255,0.05)',
                                            border: '1px solid var(--glass-border)',
                                            padding: '0.8rem',
                                            borderRadius: '8px',
                                            color: 'white'
                                        }}
                                    />
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        <label style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            border: '1px dashed var(--glass-border)',
                                            borderRadius: '8px',
                                            padding: '0.8rem',
                                            cursor: 'pointer',
                                            background: 'rgba(255,255,255,0.02)',
                                            color: 'var(--text-muted)'
                                        }}>
                                            <input
                                                type="file"
                                                accept="video/*"
                                                onChange={handleVideoFileChange}
                                                style={{ display: 'none' }}
                                            />
                                            <span><Upload size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> Choose Video File</span>
                                        </label>
                                        {videoFile && (
                                            <div style={{ fontSize: '0.9rem', color: 'var(--primary)', paddingLeft: '0.5rem' }}>
                                                Selected: {videoFile.name}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Progress Bar */}
                            {addingVideo && uploadType === 'file' && (
                                <div style={{ width: '100%', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', height: '8px', marginTop: '0.5rem' }}>
                                    <div style={{
                                        width: `${uploadProgress}%`,
                                        background: 'var(--primary)',
                                        height: '100%',
                                        transition: 'width 0.3s ease'
                                    }} />
                                    <div style={{ textAlign: 'center', fontSize: '0.8rem', marginTop: '4px' }}>{uploadProgress}% Uploading...</div>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={addingVideo}
                                className="glass-button"
                                style={{
                                    alignSelf: 'flex-start',
                                    padding: '0.8rem 1.5rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem'
                                }}
                            >
                                {addingVideo ? 'Processing...' : <><Plus size={18} /> Add Video</>}
                            </button>
                        </form>
                    </div>
                </>
            )}




            {/* Videos Section */}
            <div className="glass-panel" style={{ marginTop: '0rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                    <h3 style={{ margin: 0, textAlign: 'left' }}>Introduction Video</h3>
                    <p style={{ margin: '0.5rem 0 0', color: 'var(--text-muted)' }}>
                        Watch this videos to unlock training.
                    </p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '0.75rem', borderRadius: '50%' }}>
                    <Video size={24} style={{ color: 'var(--primary)' }} />
                </div>
            </div>

            <div className="dashboard-grid" style={{ marginBottom: '3rem' }}>
                {dashboardVideos.map((video) => {
                    // Extract video ID from URL for thumbnail or embed
                    // Supported formats: https://youtu.be/ID, https://www.youtube.com/watch?v=ID
                    let videoId = '';
                    try {
                        if (video.url.includes('youtu.be/')) {
                            videoId = video.url.split('youtu.be/')[1].split('?')[0];
                        } else if (video.url.includes('v=')) {
                            videoId = video.url.split('v=')[1].split('&')[0];
                        }
                    } catch (e) {
                        console.error('Error parsing video URL', e);
                    }

                    return (
                        <div key={video.id} className="glass-panel" style={{
                            padding: '1.5rem',
                            display: 'flex',
                            flexDirection: 'column',
                            height: '100%',
                            justifyContent: 'space-between'
                        }}>
                            <div style={{ marginBottom: '1rem' }}>
                                {videoId ? (
                                    <div style={{
                                        position: 'relative',
                                        paddingBottom: '56.25%',
                                        height: 0,
                                        overflow: 'hidden',
                                        borderRadius: '12px',
                                        marginBottom: '1rem'
                                    }}>
                                        <iframe
                                            style={{
                                                position: 'absolute',
                                                top: 0,
                                                left: 0,
                                                width: '100%',
                                                height: '100%'
                                            }}
                                            src={`https://www.youtube.com/embed/${videoId}`}
                                            title={video.title}
                                            frameBorder="0"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        />
                                    </div>
                                ) : (
                                    <div style={{
                                        position: 'relative',
                                        paddingBottom: '56.25%',
                                        height: 0,
                                        overflow: 'hidden',
                                        borderRadius: '12px',
                                        marginBottom: '1rem',
                                        background: '#000'
                                    }}>
                                        <video
                                            controls
                                            onPlay={() => setHasWatched(true)}
                                            src={video.url}
                                            style={{
                                                position: 'absolute',
                                                top: 0,
                                                left: 0,
                                                width: '100%',
                                                height: '100%'
                                            }}
                                        >
                                            Your browser does not support the video tag.
                                        </video>
                                    </div>
                                )}
                                <h4 style={{ margin: '0 0 0.5rem 0', wordBreak: 'break-word', fontSize: '1rem', lineHeight: '1.4' }}>{video.title}</h4>
                                <a
                                    href={video.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={() => setHasWatched(true)}
                                    className="glass-button"
                                    style={{
                                        fontSize: '0.8rem',
                                        padding: '0.5rem',
                                        textDecoration: 'none',
                                        textAlign: 'center',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '0.5rem',
                                        background: 'rgba(255, 255, 255, 0.05)',
                                        marginTop: '0.5rem',
                                        width: '100%'
                                    }}
                                >
                                    <ExternalLink size={14} /> View on YouTube
                                </a>
                            </div>

                            {
                                isAdmin && (
                                    <button
                                        onClick={() => handleDeleteVideo(video.id, video.title, !!(video as any).isYoutube)}
                                        className="glass-button"
                                        style={{
                                            fontSize: '0.9rem',
                                            padding: '0.6rem',
                                            textDecoration: 'none',
                                            textAlign: 'center',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '0.5rem',
                                            background: 'rgba(239, 68, 68, 0.1)',
                                            color: '#ef4444',
                                            border: '1px solid rgba(239, 68, 68, 0.2)',
                                            marginTop: 'auto',
                                            width: '100%',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <Trash2 size={16} /> Delete Video
                                    </button>
                                )
                            }
                        </div>
                    );
                })}


                {dashboardVideos.length === 0 && (
                    <div className="glass-panel text-center" style={{ padding: '3rem', gridColumn: '1 / -1' }}>
                        <Youtube size={48} style={{ color: 'var(--text-muted)', opacity: 0.5, marginBottom: '1rem' }} />
                        <p style={{ fontSize: '1.1rem', color: 'var(--text-muted)' }}>No training videos available yet.</p>
                    </div>
                )}
            </div>

            {/* Training Section */}
            <div style={{ padding: '2rem 0', textAlign: 'center', marginTop: '2rem', borderTop: '1px solid var(--glass-border)' }}>
                <h3 style={{ marginBottom: '1rem' }}>Next Steps</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                    {hasWatched || isAdmin || dashboardVideos.length === 0 ? "You have access to training modules." : "Please watch a video to unlock the training modules."}
                </p>
                <button
                    onClick={() => navigate('/training')}
                    disabled={!hasWatched && !isAdmin && dashboardVideos.length > 0}
                    className="glass-button"
                    style={{
                        width: 'auto',
                        padding: '1rem 3rem',
                        fontSize: '1.2rem',
                        opacity: (hasWatched || isAdmin || dashboardVideos.length === 0) ? 1 : 0.5,
                        cursor: (hasWatched || isAdmin || dashboardVideos.length === 0) ? 'pointer' : 'not-allowed',
                        background: (hasWatched || isAdmin || dashboardVideos.length === 0) ? 'var(--primary)' : 'rgba(255,255,255,0.1)'
                    }}
                >
                    Start Training
                </button>
            </div>

        </div>
    );
}
