import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate, useParams } from 'react-router-dom';
import { FileText, ArrowLeft, LogOut, Mic, Video, Trash2 } from 'lucide-react';

interface FileObject {
    name: string;
    id: string;
    metadata: Record<string, any>;
}

interface VideoObject {
    id: string;
    title: string;
    url: string;
    created_at: string;
    category?: string;
    isYoutube?: boolean; // Helper to distinguish
}

interface AudioObject {
    id: string;
    title: string;
    url: string;
    category?: string;
}

const ADMIN_EMAIL = "admin@example.com";

const CATEGORY_NAMES: Record<string, string> = {
    'system_rules_process': 'System Rules and System Process',
    'integration': 'Invitation',
    'enrollment': 'Enrollment',
    'i2c': 'I2C',
    'followup': 'Powerful Followups',
    'closures': 'Closings',
    'objection_handling': 'Objection Handling',
    'id_creation': 'ID Creation'
};

export default function TrainingModule() {
    const { module } = useParams();
    const navigate = useNavigate();
    const [files, setFiles] = useState<FileObject[]>([]);
    const [videos, setVideos] = useState<VideoObject[]>([]);
    const [audios, setAudios] = useState<AudioObject[]>([]);

    // Upload State
    const [videoUrl, setVideoUrl] = useState('');
    const [videoTitle, setVideoTitle] = useState('');
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [uploadType, setUploadType] = useState<'youtube' | 'file'>('youtube');

    const [audioTitle, setAudioTitle] = useState('');
    const [audioFile, setAudioFile] = useState<File | null>(null);

    const [pdfName, setPdfName] = useState('');
    const [pdfFile, setPdfFile] = useState<File | null>(null);

    const [isAdmin, setIsAdmin] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const moduleName = module ? CATEGORY_NAMES[module] || 'Module' : 'Module';

    useEffect(() => {
        const getSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                navigate('/login');
            } else {
                setIsAdmin(session.user.email === ADMIN_EMAIL);
                fetchContent();
            }
        };
        getSession();
    }, [navigate, module]);

    const fetchContent = async () => {
        if (!module) return;
        fetchFiles();
        fetchVideos();
        fetchAudios();
    }

    const fetchFiles = async () => {
        const { data, error } = await supabase.storage.from('pdfs').list('', { limit: 100 });
        if (error) {
            console.error("Error fetching PDFs:", error);
            return;
        }

        if (data) {
            console.log("Raw PDF Files:", data);
            const filtered = data.filter(x => {
                if (x.name === '.emptyFolderPlaceholder') return false;

                // 1. Check Metadata (if available)
                if (x.metadata?.category === module) return true;

                // 2. Check Filename Pattern (New: module__name__timestamp)
                if (x.name.startsWith(`${module}__`)) return true;

                // 3. Fallback for files just uploaded with previous logic (might be lost if metadata missing, but we try)
                // Previous logic: `${module}_pdf_${Date.now()}`
                if (x.name.startsWith(`${module}_pdf_`)) return true;

                return false;
            });
            setFiles(filtered);
        }
    }

    const fetchVideos = async () => {
        // Fetch YouTube Videos
        const { data: youtubeData } = await supabase
            .from('youtube_videos')
            .select('*')
            .eq('category', module);

        // Fetch Uploaded Videos (from videos table)
        const { data: uploadedData, error } = await supabase
            .from('videos')
            .select('*')
            .eq('category', module);

        if (error && error.code === '42P01') {
            console.warn("Table 'videos' does not exist yet.");
        }

        const combined: VideoObject[] = [
            ...(youtubeData || []).map((v: any) => ({ ...v, isYoutube: true })),
            ...(uploadedData || []).map((v: any) => ({ ...v, isYoutube: false }))
        ];

        setVideos(combined);
    }

    const fetchAudios = async () => {
        const { data, error } = await supabase
            .from('audios')
            .select('*')
            .eq('category', module);

        if (error && error.code === '42P01') {
            console.warn("Table 'audios' does not exist yet.");
        }

        if (data) setAudios(data);
    }

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate('/login');
    };

    // File Handlers
    const handlePdfFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) setPdfFile(e.target.files[0]);
    };
    const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) setVideoFile(e.target.files[0]);
    };
    const handleAudioFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) setAudioFile(e.target.files[0]);
    };

    const handleAddVideo = async (e: React.FormEvent) => {
        e.preventDefault();
        setUploading(true);
        setUploadProgress(0); // Reset progress
        try {
            if (!videoTitle) throw new Error('Title required');

            // Start Simulated Progress
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => (prev >= 90 ? prev : prev + 10));
            }, 500);

            if (uploadType === 'youtube') {
                if (!videoUrl) throw new Error('URL required');
                const { error } = await supabase.from('youtube_videos').insert([
                    { url: videoUrl, title: videoTitle, category: module }
                ]);
                if (error) throw error;
            } else {
                if (!videoFile) throw new Error('File required');
                const fileExt = videoFile.name.split('.').pop();
                const fileName = `${module}_${Date.now()}.${fileExt}`;

                const { error: upErr } = await supabase.storage.from('videos').upload(fileName, videoFile, {
                    cacheControl: '3600',
                    upsert: false
                });
                if (upErr) throw upErr;

                const { data: { publicUrl } } = supabase.storage.from('videos').getPublicUrl(fileName);

                const { error: dbErr } = await supabase.from('videos').insert([
                    { title: videoTitle, url: publicUrl, category: module, storage_path: fileName }
                ]);
                if (dbErr) throw dbErr;
            }
            clearInterval(progressInterval);
            setUploadProgress(100);

            setVideoTitle('');
            setVideoUrl('');
            setVideoFile(null);
            await fetchVideos();
            alert('Video added!');
        } catch (err: any) {
            alert(err.message);
        } finally {
            setUploading(false);
            setUploadProgress(0);
        }
    };

    const handleAddAudio = async (e: React.FormEvent) => {
        e.preventDefault();
        setUploading(true);
        setUploadProgress(0);
        try {
            if (!audioTitle || !audioFile) throw new Error('Title and File required');

            // Start Simulated Progress
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => (prev >= 90 ? prev : prev + 10));
            }, 500);

            const fileExt = audioFile.name.split('.').pop();
            const fileName = `${module}_audio_${Date.now()}.${fileExt}`;

            const { error: upErr } = await supabase.storage.from('audios').upload(fileName, audioFile);
            if (upErr) throw upErr;

            const { data: { publicUrl } } = supabase.storage.from('audios').getPublicUrl(fileName);

            const { error: dbErr } = await supabase.from('audios').insert([
                { title: audioTitle, url: publicUrl, category: module, storage_path: fileName }
            ]);
            if (dbErr) throw dbErr;

            clearInterval(progressInterval);
            setUploadProgress(100);

            setAudioTitle('');
            setAudioFile(null);
            await fetchAudios();
            alert('Audio added!');
        } catch (err: any) {
            alert(err.message);
        } finally {
            setUploading(false);
            setUploadProgress(0);
        }
    }

    const handlePdfUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        setUploading(true);
        setUploadProgress(0);
        try {
            if (!pdfFile || !pdfName) throw new Error('File and Name required');

            // Start Simulated Progress
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => (prev >= 90 ? prev : prev + 10));
            }, 500);

            const fileExt = pdfFile.name.split('.').pop();
            // Create a filename that encodes the module and custom name
            // Format: module__SanitizedName__Timestamp.ext
            const sanitizedName = pdfName.replace(/[^a-zA-Z0-9-_]/g, '_');
            const fileName = `${module}__${sanitizedName}__${Date.now()}.${fileExt}`;

            const { error } = await supabase.storage.from('pdfs').upload(fileName, pdfFile, {
                metadata: { custom_name: pdfName, category: module }
            });
            if (error) throw error;

            clearInterval(progressInterval);
            setUploadProgress(100);

            setPdfName('');
            setPdfFile(null);
            await fetchFiles();
            alert('PDF added!');
        } catch (err: any) {
            console.error("Upload Error:", err);
            alert(err.message);
        } finally {
            setUploading(false);
            setUploadProgress(0);
        }
    }

    // Delete Logic
    const deleteItem = async (table: 'youtube_videos' | 'videos' | 'audios', id: string) => {
        if (!confirm("Delete?")) return;
        try {
            await supabase.from(table).delete().eq('id', id);
            if (table === 'audios') fetchAudios();
            else fetchVideos();
        } catch (error: any) {
            alert(error.message);
        }
    }

    // Deletion for PDF (Storage only for now as per previous logic)
    const handleDeletePdf = async (fileName: string) => {
        if (!confirm(`Delete ${fileName}?`)) return;
        try {
            const { error } = await supabase.storage.from('pdfs').remove([fileName]);
            if (error) throw error;
            await fetchFiles();
        } catch (error: any) {
            alert(error.message);
        }
    }

    return (
        <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', paddingBottom: '3rem' }}>
            <header style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '2rem',
                padding: '1.5rem',
                borderBottom: '1px solid var(--glass-border)',
                background: 'var(--glass-bg)',
                borderRadius: '0 0 16px 16px'
            }}>
                <button
                    onClick={() => navigate('/training')}
                    className="glass-button"
                    style={{ width: 'auto', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                    <ArrowLeft size={20} /> Back
                </button>

                <h2 style={{ margin: 0, fontSize: '1.5rem' }}>{moduleName} Module</h2>

                <button
                    onClick={handleLogout}
                    className="glass-button"
                    style={{ width: 'auto', padding: '0.6rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.3)', color: '#ef4444' }} // Red tint for logout
                >
                    <LogOut size={16} /> Logout
                </button>
            </header>

            {/* Admin Inputs */}
            {isAdmin && (
                <div className="glass-panel" style={{ marginBottom: '3rem' }}>
                    <h3 style={{ marginBottom: '1.5rem' }}>Manage Content</h3>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2rem' }}>
                        {/* Video Column */}
                        <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '12px' }}>
                            <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Video size={18} /> Add Video</h4>
                            <div style={{ display: 'flex', gap: '0.5rem', margin: '1rem 0' }}>
                                <button type="button" onClick={() => setUploadType('youtube')} style={{ opacity: uploadType === 'youtube' ? 1 : 0.5, cursor: 'pointer', background: 'none', border: 'none', color: 'white', fontWeight: 'bold' }}>YouTube</button>
                                <button type="button" onClick={() => setUploadType('file')} style={{ opacity: uploadType === 'file' ? 1 : 0.5, cursor: 'pointer', background: 'none', border: 'none', color: 'white', fontWeight: 'bold' }}>Upload</button>
                            </div>
                            <form onSubmit={handleAddVideo} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                                <input className="glass-input" placeholder="Video Title" value={videoTitle} onChange={e => setVideoTitle(e.target.value)} />
                                {uploadType === 'youtube' ? (
                                    <input className="glass-input" placeholder="YouTube URL" value={videoUrl} onChange={e => setVideoUrl(e.target.value)} />
                                ) : (
                                    <input type="file" onChange={handleVideoFileChange} accept="video/*" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }} />
                                )}

                                {uploading && uploadType === 'file' && videoTitle && (
                                    <div style={{ width: '100%', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', height: '6px' }}>
                                        <div style={{ width: `${uploadProgress}%`, background: 'var(--primary)', height: '100%', transition: 'width 0.3s' }} />
                                    </div>
                                )}

                                <button type="submit" disabled={uploading} className="glass-button">{uploading ? 'Processing...' : 'Add Video'}</button>
                            </form>
                        </div>

                        {/* Audio Column */}
                        {!['system_rules_process', 'id_creation'].includes(module || '') && (
                            <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '12px' }}>
                                <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Mic size={18} /> Add Audio</h4>
                                <form onSubmit={handleAddAudio} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginTop: '1rem' }}>
                                    <input className="glass-input" placeholder="Audio Title" value={audioTitle} onChange={e => setAudioTitle(e.target.value)} />
                                    <input type="file" onChange={handleAudioFileChange} accept="audio/*" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }} />

                                    {uploading && audioTitle && (
                                        <div style={{ width: '100%', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', height: '6px' }}>
                                            <div style={{ width: `${uploadProgress}%`, background: 'var(--primary)', height: '100%', transition: 'width 0.3s' }} />
                                        </div>
                                    )}

                                    <button type="submit" disabled={uploading} className="glass-button">{uploading ? 'Processing...' : 'Add Audio'}</button>
                                </form>
                            </div>
                        )}

                        {/* PDF Column */}
                        <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '12px' }}>
                            <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><FileText size={18} /> Add PDF</h4>
                            <form onSubmit={handlePdfUpload} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginTop: '1rem' }}>
                                <input className="glass-input" placeholder="PDF Name" value={pdfName} onChange={e => setPdfName(e.target.value)} />
                                <input type="file" onChange={handlePdfFileChange} accept="application/pdf" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }} />

                                {uploading && pdfName && (
                                    <div style={{ width: '100%', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', height: '6px' }}>
                                        <div style={{ width: `${uploadProgress}%`, background: 'var(--primary)', height: '100%', transition: 'width 0.3s' }} />
                                    </div>
                                )}

                                <button type="submit" disabled={uploading} className="glass-button">{uploading ? 'Processing...' : 'Add PDF'}</button>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Content Display */}

            {/* Videos */}
            <div style={{ marginBottom: '3rem' }}>
                <h3 style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>Videos</h3>
                <div className="dashboard-grid">
                    {videos.map(video => (
                        <div key={video.id} className="glass-panel" style={{ padding: '1rem' }}>
                            <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: '8px', marginBottom: '1rem', background: '#000' }}>
                                {video.isYoutube ? (
                                    <iframe
                                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
                                        src={`https://www.youtube.com/embed/${video.url.includes('v=') ? video.url.split('v=')[1] : video.url.split('/').pop()}`}
                                        frameBorder="0"
                                        allowFullScreen
                                    />
                                ) : (
                                    <video controls src={video.url} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} />
                                )}
                            </div>
                            <h4 style={{ fontSize: '1rem' }}>{video.title}</h4>
                            {isAdmin && (
                                <button
                                    onClick={() => deleteItem(video.isYoutube ? 'youtube_videos' : 'videos', video.id)}
                                    className="glass-button"
                                    style={{
                                        color: '#ef4444',
                                        background: 'rgba(239, 68, 68, 0.1)',
                                        borderColor: 'rgba(239, 68, 68, 0.2)',
                                        width: 'auto',
                                        padding: '0.5rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                    }}
                                    title="Delete Video"
                                >
                                    <Trash2 size={16} />
                                </button>
                            )}
                        </div>
                    ))}
                    {videos.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No videos found.</p>}
                </div>
            </div>

            {/* Audios */}
            {!['system_rules_process', 'id_creation'].includes(module || '') && (
                <div style={{ marginBottom: '3rem' }}>
                    <h3 style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>Audios</h3>
                    <div className="dashboard-grid">
                        {audios.map(audio => (
                            <div key={audio.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Mic size={20} color="var(--primary)" />
                                    <h4 style={{ margin: 0 }}>{audio.title}</h4>
                                </div>
                                <audio controls src={audio.url} style={{ width: '100%', marginTop: 'auto' }} />
                                {isAdmin && (
                                    <button
                                        onClick={() => deleteItem('audios', audio.id)}
                                        className="glass-button"
                                        style={{
                                            color: '#ef4444',
                                            background: 'rgba(239, 68, 68, 0.1)',
                                            borderColor: 'rgba(239, 68, 68, 0.2)',
                                            width: 'auto',
                                            padding: '0.5rem',
                                            alignSelf: 'flex-start'
                                        }}
                                        title="Delete Audio"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                )}
                            </div>
                        ))}
                        {audios.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No audios found.</p>}
                    </div>
                </div>
            )}

            {/* PDFs */}
            <div>
                <h3 style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>Documents</h3>
                <div className="dashboard-grid">
                    {files.map(file => (
                        <div key={file.id} className="glass-panel" style={{ padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                                <FileText size={20} color="var(--primary)" />
                                <span>{(() => {
                                    if (file.metadata?.custom_name) return file.metadata.custom_name;
                                    const parts = file.name.split('__');
                                    if (parts.length >= 3) return parts[1].replace(/_/g, ' ');
                                    return file.name;
                                })()}</span>
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <a href={supabase.storage.from('pdfs').getPublicUrl(file.name).data.publicUrl} target="_blank" className="glass-button" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', width: 'auto' }}>View</a>
                                {isAdmin && (
                                    <button
                                        onClick={() => handleDeletePdf(file.name)}
                                        className="glass-button"
                                        style={{
                                            color: '#ef4444',
                                            background: 'rgba(239, 68, 68, 0.1)',
                                            borderColor: 'rgba(239, 68, 68, 0.2)',
                                            width: 'auto',
                                            padding: '0.5rem'
                                        }}
                                        title="Delete PDF"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
