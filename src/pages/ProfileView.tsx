import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { collection, query, where, getDocs, addDoc, orderBy, limit, Timestamp, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { UserProfile, Interaction, Review } from '../types';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';
import { Star, MessageCircle, Send, Plus, ExternalLink, ShieldCheck, Layout, GraduationCap, Award } from 'lucide-react';
import { cn, formatDate } from '../lib/utils';
import { useAuthState } from '../hooks/useAuthState';

export default function ProfileView() {
  const { publicId } = useParams();
  const { user } = useAuthState();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [ratingValue, setRatingValue] = useState(5);
  const [showReviewModal, setShowReviewModal] = useState(false);

  useEffect(() => {
    async function fetchProfile() {
      if (!publicId) return;
      const q = query(collection(db, 'users'), where('publicId', '==', publicId), limit(1));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const p = querySnapshot.docs[0].data() as UserProfile;
        setProfile({ ...p, id: querySnapshot.docs[0].id });
      }
      setLoading(false);
    }
    fetchProfile();
  }, [publicId]);

  useEffect(() => {
    if (!profile) return;
    
    // Real-time interactions (comments)
    const qI = query(collection(db, 'interactions'), where('profileId', '==', profile.id), orderBy('timestamp', 'desc'));
    const unsubI = onSnapshot(qI, (snap) => {
      setInteractions(snap.docs.map(doc => ({ ...doc.data() as Interaction, id: doc.id })));
    });

    // Reviews (ratings as employee)
    const qR = query(collection(db, 'reviews'), where('targetId', '==', profile.id), where('targetType', '==', 'user'), orderBy('timestamp', 'desc'));
    const unsubR = onSnapshot(qR, (snap) => {
      setReviews(snap.docs.map(doc => ({ ...doc.data() as Review, id: doc.id })));
    });

    return () => {
      unsubI();
      unsubR();
    };
  }, [profile]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !commentText.trim()) return;

    try {
      await addDoc(collection(db, 'interactions'), {
        profileId: profile.id,
        authorId: user.uid,
        authorName: user.displayName || 'Anonymous',
        text: commentText,
        timestamp: Timestamp.now()
      });
      setCommentText('');
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddReview = async () => {
    if (!user || !profile) return;
    try {
      await addDoc(collection(db, 'reviews'), {
        reviewerId: user.uid,
        reviewerName: user.displayName || 'Anonymous',
        rating: ratingValue,
        comment: commentText, // reuse comment text or add new state
        timestamp: Timestamp.now(),
        targetType: 'user',
        targetId: profile.id
      });
      setShowReviewModal(false);
      setCommentText('');
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center">
      <div className="animate-pulse text-zinc-400">Loading profile...</div>
    </div>
  );

  if (!profile || (!profile.isPublic && user?.uid !== profile.id)) return (
    <div className="max-w-xl mx-auto mt-20 p-8 pt-20 text-center">
      <h2 className="text-2xl font-bold mb-4">Profile Unavailable</h2>
      <p className="text-zinc-500 mb-8">This profile is private or does not exist.</p>
      <Link to="/" className="text-blue-600 hover:underline">Return Home</Link>
    </div>
  );

  const avgRating = reviews.length > 0 
    ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length 
    : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <Helmet>
        <title>{profile.displayName} | Online Portfolio</title>
        <meta name="description" content={profile.bio} />
        {/* Basic SEO */}
        <meta property="og:title" content={`${profile.displayName} - Portfolio`} />
        <meta property="og:description" content={profile.bio} />
        <meta property="og:type" content="profile" />
      </Helmet>

      <section className="text-center mb-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative inline-block mb-6"
        >
          {profile.photoUrl ? (
            <img src={profile.photoUrl} alt={profile.displayName} className="w-32 h-32 rounded-full object-cover border-4 border-white dark:border-zinc-800 shadow-xl" />
          ) : (
            <div className="w-32 h-32 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-3xl font-bold border-4 border-white dark:border-zinc-800 shadow-xl">
              {profile.displayName.charAt(0)}
            </div>
          )}
          {avgRating > 0 && (
            <div className="absolute -bottom-2 -right-2 bg-yellow-400 text-zinc-900 px-3 py-1 rounded-full text-xs font-bold flex items-center shadow-lg border-2 border-white dark:border-zinc-800">
              <Star className="w-3 h-3 mr-1 fill-current" />
              {avgRating.toFixed(1)}
            </div>
          )}
        </motion.div>
        <h1 className="text-4xl font-extrabold text-zinc-900 dark:text-white mb-2">{profile.displayName}</h1>
        <p className="text-xl text-zinc-500 dark:text-zinc-400 max-w-2xl mx-auto">{profile.bio}</p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
        <div className="md:col-span-2 space-y-12">
          {/* Experience Section */}
          <section>
            <h2 className="text-2xl font-bold mb-6 flex items-center">
              <ShieldCheck className="w-6 h-6 mr-2 text-blue-600" />
              Professional Experience
            </h2>
            <div className="space-y-8 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-px before:bg-zinc-200 dark:before:bg-zinc-800">
              {profile.cv.experiences.map((exp, idx) => (
                <div key={idx} className="relative pl-10">
                  <div className="absolute left-1.5 top-2 w-3 h-3 bg-blue-600 rounded-full shadow-[0_0_0_4px_rgba(37,99,235,0.1)]"></div>
                  <div className="flex justify-between items-start mb-1">
                    <h3 className="text-lg font-bold text-zinc-900 dark:text-white">{exp.title}</h3>
                    <span className="text-sm font-medium text-blue-600 bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-full">{exp.period}</span>
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-300 font-medium mb-3">{exp.companyName}</p>
                  <p className="text-zinc-500 text-sm leading-relaxed">{exp.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Education Section */}
          {profile.cv.education && profile.cv.education.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <GraduationCap className="w-6 h-6 mr-2 text-blue-600" />
                Education
              </h2>
              <div className="space-y-6">
                {profile.cv.education.map((edu, idx) => (
                  <div key={idx} className="flex justify-between items-start border-l-2 border-zinc-100 dark:border-zinc-800 pl-4 py-1">
                    <div>
                      <h3 className="text-lg font-bold text-zinc-900 dark:text-white">{edu.school}</h3>
                      <p className="text-zinc-600 dark:text-zinc-400 font-medium">{edu.degree}</p>
                    </div>
                    <span className="text-sm font-bold text-zinc-400">{edu.year}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Projects Section */}
          {profile.cv.projects && profile.cv.projects.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <Layout className="w-6 h-6 mr-2 text-blue-600" />
                Key Projects
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {profile.cv.projects.map((proj, idx) => (
                  <div key={idx} className="p-5 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-zinc-900 dark:text-white leading-tight">{proj.title}</h3>
                      {proj.link && (
                        <a href={proj.link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700">
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                    <p className="text-zinc-500 text-xs leading-relaxed line-clamp-3">{proj.description}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Certifications Section */}
          {profile.cv.certifications && profile.cv.certifications.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <Award className="w-6 h-6 mr-2 text-blue-600" />
                Certifications & Awards
              </h2>
              <div className="grid grid-cols-1 gap-4">
                {profile.cv.certifications.map((cert, idx) => (
                  <div key={idx} className="flex items-center space-x-4 p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-100 dark:border-zinc-800">
                    <div className="w-10 h-10 bg-white dark:bg-zinc-800 rounded-full flex items-center justify-center text-yellow-500 shadow-sm">
                      <Award className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-zinc-900 dark:text-white">{cert.name}</h3>
                      <p className="text-xs text-zinc-500">{cert.issuer} • {cert.year}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Interaction Section */}
          <section className="bg-zinc-50 dark:bg-zinc-900/50 p-6 rounded-3xl border border-zinc-100 dark:border-zinc-800">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold flex items-center">
                <MessageCircle className="w-5 h-5 mr-2" />
                References & Comments
              </h2>
            </div>

            {user && user.uid !== profile.id && (
              <form onSubmit={handleAddComment} className="mb-8 p-4 bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-zinc-100 dark:border-zinc-800">
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Leave a reference or comment..."
                  className="w-full bg-transparent border-none focus:ring-0 text-sm resize-none"
                  rows={2}
                />
                <div className="flex justify-between items-center mt-2 pt-2 border-t border-zinc-50 dark:border-zinc-800">
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowReviewModal(true)}
                      className="text-xs font-medium text-blue-600 hover:underline flex items-center"
                    >
                      <Star className="w-3 h-3 mr-1" /> Add Rating
                    </button>
                  </div>
                  <button type="submit" className="bg-blue-600 p-2 rounded-full text-white hover:bg-blue-700 transition-colors">
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {interactions.map((int) => (
                <div key={int.id} className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm transition-all hover:shadow-md">
                   <div className="flex justify-between mb-2">
                     <span className="font-bold text-sm tracking-tight">{int.authorName}</span>
                     <span className="text-[10px] text-zinc-400 uppercase tracking-widest">{formatDate(int.timestamp?.toDate())}</span>
                   </div>
                   <p className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed">{int.text}</p>
                </div>
              ))}
              {interactions.length === 0 && (
                <p className="text-center py-8 text-zinc-400 text-sm">No comments yet. Be the first to leave one!</p>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-8">
          <section>
            <h2 className="text-lg font-bold mb-4">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {profile.cv.skills.map((skill, idx) => (
                <span key={idx} className="px-4 py-1.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-full text-xs font-semibold tracking-wide">
                  {skill}
                </span>
              ))}
            </div>
          </section>

          {reviews.length > 0 && (
            <section>
              <h2 className="text-lg font-bold mb-4">Recent Reviews</h2>
              <div className="space-y-3">
                {reviews.slice(0, 3).map((rev) => (
                  <div key={rev.id} className="p-3 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800">
                    <div className="flex text-yellow-400 mb-1">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-current" />
                      ))}
                    </div>
                    <p className="text-xs text-zinc-500 line-clamp-2 italic">"{rev.comment}"</p>
                    <p className="text-[10px] font-bold mt-2 uppercase tracking-widest text-zinc-400">— {rev.reviewerName}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="p-6 bg-blue-600 text-white rounded-3xl shadow-xl shadow-blue-500/20 relative overflow-hidden group">
            <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-500"></div>
            <h3 className="font-bold text-lg mb-2">Want a professional profile like this?</h3>
            <p className="text-blue-100 text-sm mb-4">Join our community and build your CV today.</p>
            <Link to="/" className="inline-flex items-center font-bold text-sm bg-white text-blue-600 px-4 py-2 rounded-full hover:bg-zinc-100 transition-colors">
              Join Free <ExternalLink className="w-3 h-3 ml-2" />
            </Link>
          </div>
        </aside>
      </div>

      {/* Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-sm rounded-3xl p-8 shadow-2xl relative">
            <h3 className="text-xl font-bold mb-6 text-center">Rate as Employee</h3>
            <div className="flex justify-center space-x-2 mb-8">
              {[1, 2, 3, 4, 5].map((val) => (
                <button
                  key={val}
                  onClick={() => setRatingValue(val)}
                  className={cn("transition-transform hover:scale-110", val <= ratingValue ? "text-yellow-400" : "text-zinc-200 dark:text-zinc-800")}
                >
                  <Star className="w-10 h-10 fill-current" />
                </button>
              ))}
            </div>
            <div className="space-y-4">
              <button
                onClick={handleAddReview}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors"
              >
                Submit Rating
              </button>
              <button
                onClick={() => setShowReviewModal(false)}
                className="w-full py-3 text-zinc-500 font-medium hover:text-zinc-900 dark:hover:text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
