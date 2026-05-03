import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { useAuthState } from '../hooks/useAuthState';
import { UserProfile, Experience, Education, Project, Certification } from '../types';
import { Save, Plus, Trash2, Eye, Layout, Settings as SettingsIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export default function Dashboard() {
  const { user } = useAuthState();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'cv' | 'settings'>('info');

  useEffect(() => {
    async function loadProfile() {
      if (!user) return;
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        setProfile(docSnap.data() as UserProfile);
      } else {
        const initialProfile: UserProfile = {
          id: user.uid,
          displayName: user.displayName || '',
          bio: '',
          photoUrl: user.photoURL || '',
          publicId: user.uid.slice(0, 8),
          isPublic: true,
          settings: { darkMode: false, theme: 'blue' },
          cv: { experiences: [], education: [], projects: [], certifications: [], skills: [] }
        };
        await setDoc(docRef, initialProfile);
        setProfile(initialProfile);
      }
      setLoading(false);
    }
    loadProfile();
  }, [user]);

  const handleSave = async () => {
    if (!user || !profile) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'users', user.uid), profile);
      // Also update some denormalized data if needed
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

const [enhancing, setEnhancing] = useState<string | null>(null);

  const enhanceWithAI = async (text: string, type: 'bio' | 'experience') => {
    if (!text.trim()) return;
    setEnhancing(type);
    try {
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = type === 'bio' 
        ? `Enhance this professional bio to be more engaging and polished: ${text}`
        : `Rewrite this job experience description to be more results-oriented and professional: ${text}`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });
      
      if (response.text) {
        if (type === 'bio') {
          setProfile(p => p ? { ...p, bio: response.text || '' } : null);
        }
      }
      return response.text;
    } catch (e) {
      console.error(e);
    } finally {
      setEnhancing(null);
    }
  };

  if (loading || !profile) return (
    <div className="flex h-screen items-center justify-center">
      <div className="animate-pulse text-zinc-400">Loading editor...</div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Portfolio Editor</h1>
          <p className="text-zinc-500">Customize your digital presence</p>
        </div>
        <div className="flex space-x-3">
          <a
            href={`/p/${profile.publicId}`}
            target="_blank"
            className="flex items-center px-4 py-2 text-sm font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
          >
            <Eye className="w-4 h-4 mr-2" />
            Preview
          </a>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-sm"
          >
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <aside className="md:col-span-1 space-y-2">
          <TabButton active={activeTab === 'info'} onClick={() => setActiveTab('info')} icon={<Layout className="w-4 h-4" />}>Basic Info</TabButton>
          <TabButton active={activeTab === 'cv'} onClick={() => setActiveTab('cv')} icon={<BriefcaseIcon className="w-4 h-4" />}>Resume / CV</TabButton>
          <TabButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={<SettingsIcon className="w-4 h-4" />}>Settings</TabButton>
        </aside>

        <div className="md:col-span-3 bg-white dark:bg-zinc-900 p-8 rounded-2xl shadow-sm border border-zinc-100 dark:border-zinc-800">
          {activeTab === 'info' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold">General Information</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-500 mb-1">Display Name</label>
                  <input
                    type="text"
                    value={profile.displayName}
                    onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-zinc-500">Bio / Headline</label>
                    <button 
                      onClick={() => enhanceWithAI(profile.bio, 'bio')}
                      disabled={enhancing === 'bio'}
                      className="text-xs text-blue-600 hover:underline font-medium"
                    >
                      {enhancing === 'bio' ? 'Enhancing...' : 'Magic Enhance ✨'}
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={profile.bio}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-500 mb-1">Public URL ID</label>
                  <div className="flex items-center space-x-2">
                    <span className="text-zinc-400">/p/</span>
                    <input
                      type="text"
                      value={profile.publicId}
                      onChange={(e) => setProfile({ ...profile, publicId: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                      className="flex-1 px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'cv' && (
            <div className="space-y-10">
              <section>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Professional Experience</h2>
                  <button
                    onClick={() => {
                      const newExp: Experience = { companyName: '', title: '', period: '', description: '' };
                      setProfile({ ...profile, cv: { ...profile.cv, experiences: [newExp, ...profile.cv.experiences] } });
                    }}
                    className="p-1 px-3 bg-zinc-100 dark:bg-zinc-800 rounded flex items-center text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700"
                  >
                    <Plus className="w-4 h-4 mr-1" /> Add
                  </button>
                </div>
                <div className="space-y-6">
                  {profile.cv.experiences.map((exp, idx) => (
                    <div key={idx} className="relative p-4 border border-zinc-100 dark:border-zinc-800 rounded-xl">
                      <button
                        onClick={() => {
                          const newExps = [...profile.cv.experiences];
                          newExps.splice(idx, 1);
                          setProfile({ ...profile, cv: { ...profile.cv, experiences: newExps } });
                        }}
                        className="absolute top-4 right-4 text-zinc-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <input
                          placeholder="Company Name"
                          value={exp.companyName}
                          onChange={(e) => {
                            const newExps = [...profile.cv.experiences];
                            newExps[idx].companyName = e.target.value;
                            setProfile({ ...profile, cv: { ...profile.cv, experiences: newExps } });
                          }}
                          className="bg-transparent border-b border-zinc-200 dark:border-zinc-800 py-1 focus:border-blue-500 outline-none"
                        />
                        <input
                          placeholder="Dates (e.g. 2021 - Present)"
                          value={exp.period}
                          onChange={(e) => {
                            const newExps = [...profile.cv.experiences];
                            newExps[idx].period = e.target.value;
                            setProfile({ ...profile, cv: { ...profile.cv, experiences: newExps } });
                          }}
                          className="bg-transparent border-b border-zinc-200 dark:border-zinc-800 py-1 focus:border-blue-500 outline-none"
                        />
                      </div>
                        <input
                          placeholder="Job Title"
                          value={exp.title}
                          onChange={(e) => {
                            const newExps = [...profile.cv.experiences];
                            newExps[idx].title = e.target.value;
                            setProfile({ ...profile, cv: { ...profile.cv, experiences: newExps } });
                          }}
                          className="w-full bg-transparent border-b border-zinc-200 dark:border-zinc-800 py-1 mb-2 focus:border-blue-500 outline-none font-medium"
                        />
                        <div className="flex justify-end mb-2">
                          <button 
                            onClick={async () => {
                              const enhanced = await enhanceWithAI(exp.description, 'experience');
                              if (enhanced) {
                                const newExps = [...profile.cv.experiences];
                                newExps[idx].description = enhanced;
                                setProfile({ ...profile, cv: { ...profile.cv, experiences: newExps } });
                              }
                            }}
                            disabled={enhancing === 'experience'}
                            className="text-[10px] uppercase font-bold tracking-widest text-blue-600 hover:text-blue-700"
                          >
                            AI Polish ✨
                          </button>
                        </div>
                        <textarea
                        placeholder="Description of your role and achievements..."
                        rows={3}
                        value={exp.description}
                        onChange={(e) => {
                          const newExps = [...profile.cv.experiences];
                          newExps[idx].description = e.target.value;
                          setProfile({ ...profile, cv: { ...profile.cv, experiences: newExps } });
                        }}
                        className="w-full bg-transparent border border-zinc-200 dark:border-zinc-800 rounded p-2 focus:ring-1 focus:ring-blue-500 outline-none text-sm resize-none"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Education</h2>
                  <button
                    onClick={() => {
                      const newEdu: Education = { school: '', degree: '', year: '' };
                      setProfile({ ...profile, cv: { ...profile.cv, education: [newEdu, ...profile.cv.education] } });
                    }}
                    className="p-1 px-3 bg-zinc-100 dark:bg-zinc-800 rounded flex items-center text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700"
                  >
                    <Plus className="w-4 h-4 mr-1" /> Add
                  </button>
                </div>
                <div className="space-y-6">
                  {profile.cv.education?.map((edu, idx) => (
                    <div key={idx} className="relative p-4 border border-zinc-100 dark:border-zinc-800 rounded-xl">
                      <button
                        onClick={() => {
                          const newEdu = [...profile.cv.education];
                          newEdu.splice(idx, 1);
                          setProfile({ ...profile, cv: { ...profile.cv, education: newEdu } });
                        }}
                        className="absolute top-4 right-4 text-zinc-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <input
                          placeholder="School / University"
                          value={edu.school}
                          onChange={(e) => {
                            const newEdu = [...profile.cv.education];
                            newEdu[idx].school = e.target.value;
                            setProfile({ ...profile, cv: { ...profile.cv, education: newEdu } });
                          }}
                          className="bg-transparent border-b border-zinc-200 dark:border-zinc-800 py-1 focus:border-blue-500 outline-none"
                        />
                        <input
                          placeholder="Year (e.g. 2020)"
                          value={edu.year}
                          onChange={(e) => {
                            const newEdu = [...profile.cv.education];
                            newEdu[idx].year = e.target.value;
                            setProfile({ ...profile, cv: { ...profile.cv, education: newEdu } });
                          }}
                          className="bg-transparent border-b border-zinc-200 dark:border-zinc-800 py-1 focus:border-blue-500 outline-none"
                        />
                      </div>
                      <input
                        placeholder="Degree / Major"
                        value={edu.degree}
                        onChange={(e) => {
                          const newEdu = [...profile.cv.education];
                          newEdu[idx].degree = e.target.value;
                          setProfile({ ...profile, cv: { ...profile.cv, education: newEdu } });
                        }}
                        className="w-full bg-transparent border-b border-zinc-200 dark:border-zinc-800 py-1 focus:border-blue-500 outline-none font-medium"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Projects</h2>
                  <button
                    onClick={() => {
                      const newProj: Project = { title: '', description: '', link: '' };
                      setProfile({ ...profile, cv: { ...profile.cv, projects: [newProj, ...profile.cv.projects] } });
                    }}
                    className="p-1 px-3 bg-zinc-100 dark:bg-zinc-800 rounded flex items-center text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700"
                  >
                    <Plus className="w-4 h-4 mr-1" /> Add
                  </button>
                </div>
                <div className="space-y-6">
                  {profile.cv.projects?.map((proj, idx) => (
                    <div key={idx} className="relative p-4 border border-zinc-100 dark:border-zinc-800 rounded-xl">
                      <button
                        onClick={() => {
                          const newProjs = [...profile.cv.projects];
                          newProjs.splice(idx, 1);
                          setProfile({ ...profile, cv: { ...profile.cv, projects: newProjs } });
                        }}
                        className="absolute top-4 right-4 text-zinc-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <input
                        placeholder="Project Title"
                        value={proj.title}
                        onChange={(e) => {
                          const newProjs = [...profile.cv.projects];
                          newProjs[idx].title = e.target.value;
                          setProfile({ ...profile, cv: { ...profile.cv, projects: newProjs } });
                        }}
                        className="w-full bg-transparent border-b border-zinc-200 dark:border-zinc-800 py-1 mb-4 focus:border-blue-500 outline-none font-medium"
                      />
                      <input
                        placeholder="Project Link (Optional)"
                        value={proj.link}
                        onChange={(e) => {
                          const newProjs = [...profile.cv.projects];
                          newProjs[idx].link = e.target.value;
                          setProfile({ ...profile, cv: { ...profile.cv, projects: newProjs } });
                        }}
                        className="w-full bg-transparent border-b border-zinc-200 dark:border-zinc-800 py-1 mb-4 focus:border-blue-500 outline-none text-sm text-blue-600"
                      />
                      <textarea
                        placeholder="Project description..."
                        rows={2}
                        value={proj.description}
                        onChange={(e) => {
                          const newProjs = [...profile.cv.projects];
                          newProjs[idx].description = e.target.value;
                          setProfile({ ...profile, cv: { ...profile.cv, projects: newProjs } });
                        }}
                        className="w-full bg-transparent border border-zinc-200 dark:border-zinc-800 rounded p-2 focus:ring-1 focus:ring-blue-500 outline-none text-sm resize-none"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Certifications & Awards</h2>
                  <button
                    onClick={() => {
                      const newCert: Certification = { name: '', issuer: '', year: '' };
                      const certs = profile.cv.certifications || [];
                      setProfile({ ...profile, cv: { ...profile.cv, certifications: [newCert, ...certs] } });
                    }}
                    className="p-1 px-3 bg-zinc-100 dark:bg-zinc-800 rounded flex items-center text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700"
                  >
                    <Plus className="w-4 h-4 mr-1" /> Add
                  </button>
                </div>
                <div className="space-y-6">
                  {profile.cv.certifications?.map((cert, idx) => (
                    <div key={idx} className="relative p-4 border border-zinc-100 dark:border-zinc-800 rounded-xl">
                      <button
                        onClick={() => {
                          const newCerts = [...(profile.cv.certifications || [])];
                          newCerts.splice(idx, 1);
                          setProfile({ ...profile, cv: { ...profile.cv, certifications: newCerts } });
                        }}
                        className="absolute top-4 right-4 text-zinc-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <input
                          placeholder="Issuer"
                          value={cert.issuer}
                          onChange={(e) => {
                            const newCerts = [...(profile.cv.certifications || [])];
                            newCerts[idx].issuer = e.target.value;
                            setProfile({ ...profile, cv: { ...profile.cv, certifications: newCerts } });
                          }}
                          className="bg-transparent border-b border-zinc-200 dark:border-zinc-800 py-1 focus:border-blue-500 outline-none"
                        />
                        <input
                          placeholder="Year"
                          value={cert.year}
                          onChange={(e) => {
                            const newCerts = [...(profile.cv.certifications || [])];
                            newCerts[idx].year = e.target.value;
                            setProfile({ ...profile, cv: { ...profile.cv, certifications: newCerts } });
                          }}
                          className="bg-transparent border-b border-zinc-200 dark:border-zinc-800 py-1 focus:border-blue-500 outline-none"
                        />
                      </div>
                      <input
                        placeholder="Certification Name"
                        value={cert.name}
                        onChange={(e) => {
                          const newCerts = [...(profile.cv.certifications || [])];
                          newCerts[idx].name = e.target.value;
                          setProfile({ ...profile, cv: { ...profile.cv, certifications: newCerts } });
                        }}
                        className="w-full bg-transparent border-b border-zinc-200 dark:border-zinc-800 py-1 focus:border-blue-500 outline-none font-medium"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Skills</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {profile.cv.skills.map((skill, idx) => (
                    <span key={idx} className="px-3 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full text-sm flex items-center">
                      {skill}
                      <button
                        onClick={() => {
                          const newSkills = [...profile.cv.skills];
                          newSkills.splice(idx, 1);
                          setProfile({ ...profile, cv: { ...profile.cv, skills: newSkills } });
                        }}
                        className="ml-2 hover:text-red-500"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                  <input
                    placeholder="Add a skill and press Enter"
                    className="px-3 py-1 bg-transparent border border-dashed border-zinc-300 dark:border-zinc-700 rounded-full text-sm outline-none focus:border-blue-500"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const val = e.currentTarget.value.trim();
                        if (val && !profile.cv.skills.includes(val)) {
                          setProfile({ ...profile, cv: { ...profile.cv, skills: [...profile.cv.skills, val] } });
                          e.currentTarget.value = '';
                        }
                      }
                    }}
                  />
                </div>
              </section>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold">Preferences</h2>
              <div className="flex items-center justify-between p-4 border border-zinc-100 dark:border-zinc-800 rounded-xl">
                <div>
                  <h3 className="font-medium">Public Profile</h3>
                  <p className="text-xs text-zinc-500">Allow anyone with the link to see your CV</p>
                </div>
                <button
                  onClick={() => setProfile({ ...profile, isPublic: !profile.isPublic })}
                  className={cn(
                    "w-12 h-6 rounded-full transition-colors relative",
                    profile.isPublic ? "bg-blue-600" : "bg-zinc-300 dark:bg-zinc-700"
                  )}
                >
                  <div className={cn(
                    "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                    profile.isPublic ? "left-7" : "left-1"
                  )} />
                </button>
              </div>
              <div className="p-4 border border-zinc-100 dark:border-zinc-800 rounded-xl space-y-4">
                <h3 className="font-medium">Custom Domain Mapping</h3>
                <p className="text-sm text-zinc-500">Enter your domain name (e.g., portfolio.yourname.com). You must also add a CNAME record in your DNS settings.</p>
                <input
                  type="text"
                  placeholder="portfolio.yourname.com"
                  value={profile.customDomain || ''}
                  onChange={(e) => setProfile({ ...profile, customDomain: e.target.value.toLowerCase().trim() })}
                  className="w-full px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <div className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded border border-zinc-200 dark:border-zinc-800 font-mono text-xs">
                  <p className="font-bold mb-1">Required DNS Record:</p>
                  Type: CNAME <br />
                  Name: @ or www <br />
                  Value: {window.location.host}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, children }: { active: boolean, onClick: () => void, icon: React.ReactNode, children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center px-4 py-3 rounded-xl transition-all",
        active 
          ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium" 
          : "text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-900"
      )}
    >
      <span className="mr-3">{icon}</span>
      {children}
    </button>
  );
}

function BriefcaseIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  );
}
