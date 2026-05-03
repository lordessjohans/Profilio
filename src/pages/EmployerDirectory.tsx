import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, addDoc, Timestamp, onSnapshot, where, orderBy } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Employer, Review } from '../types';
import { Building2, Search, Star, MessageSquarePlus, Globe, TrendingUp, Plus } from 'lucide-react';
import { cn, formatDate } from '../lib/utils';
import { useAuthState } from '../hooks/useAuthState';
import { motion, AnimatePresence } from 'motion/react';

export default function EmployerDirectory() {
  const { user } = useAuthState();
  const [employers, setEmployers] = useState<Employer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedEmployer, setSelectedEmployer] = useState<Employer | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);

  // Add Employer Form State
  const [newEmployer, setNewEmployer] = useState({ name: '', website: '', description: '' });

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'employers'), (snap) => {
      setEmployers(snap.docs.map(doc => ({ ...doc.data() as Employer, id: doc.id })));
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (selectedEmployer) {
      const q = query(
        collection(db, 'reviews'), 
        where('targetId', '==', selectedEmployer.id), 
        where('targetType', '==', 'employer'),
        orderBy('timestamp', 'desc')
      );
      const unsub = onSnapshot(q, (snap) => {
        setReviews(snap.docs.map(doc => ({ ...doc.data() as Review, id: doc.id })));
      });
      return unsub;
    }
  }, [selectedEmployer]);

  const handleAddEmployer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmployer.name) return;
    try {
      await addDoc(collection(db, 'employers'), newEmployer);
      setShowAddModal(false);
      setNewEmployer({ name: '', website: '', description: '' });
    } catch (e) {
      console.error(e);
    }
  };

  const filteredEmployers = employers.filter(emp => 
    emp.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <header className="mb-12 text-center">
        <h1 className="text-4xl font-extrabold mb-4">Employer Insights</h1>
        <p className="text-zinc-500 max-w-2xl mx-auto">Discover job experiences and ratings from verified employees. Help others find great places to work.</p>
        
        <div className="mt-8 relative max-w-xl mx-auto">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search companies..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
          />
        </div>
      </header>

      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold">Featured Companies</h2>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4 mr-2" /> Add Company
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEmployers.map((emp) => (
          <div key={emp.id}>
            <EmployerCard 
              employer={emp} 
              onClick={() => setSelectedEmployer(emp)} 
            />
          </div>
        ))}
      </div>

      <AnimatePresence>
        {selectedEmployer && (
          <EmployerDetails 
            employer={selectedEmployer} 
            reviews={reviews} 
            onClose={() => setSelectedEmployer(null)} 
          />
        )}
      </AnimatePresence>

      {/* Add Employer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-3xl p-8 shadow-2xl"
          >
            <h3 className="text-2xl font-bold mb-6">Add New Employer</h3>
            <form onSubmit={handleAddEmployer} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-500 mb-1">Company Name</label>
                <input
                  required
                  value={newEmployer.name}
                  onChange={(e) => setNewEmployer({ ...newEmployer, name: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-500 mb-1">Website</label>
                <input
                  type="url"
                  value={newEmployer.website}
                  onChange={(e) => setNewEmployer({ ...newEmployer, website: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-500 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={newEmployer.description}
                  onChange={(e) => setNewEmployer({ ...newEmployer, description: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button type="submit" className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700">Save</button>
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 text-zinc-500 font-medium">Cancel</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function EmployerCard({ employer, onClick }: { employer: Employer, onClick: () => void }) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-100 dark:border-zinc-800 cursor-pointer hover:shadow-xl transition-all shadow-sm"
    >
      <div className="flex items-center space-x-4 mb-4">
        <div className="w-14 h-14 bg-zinc-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center text-zinc-400">
          <Building2 className="w-8 h-8" />
        </div>
        <div>
          <h3 className="font-bold text-lg">{employer.name}</h3>
          {employer.website && (
            <p className="text-xs text-blue-600 truncate max-w-[150px]">{employer.website.replace('https://', '')}</p>
          )}
        </div>
      </div>
      <p className="text-sm text-zinc-500 line-clamp-2 mb-6">{employer.description || "No description provided."}</p>
      <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest text-zinc-400">
         <span className="flex items-center"><TrendingUp className="w-3 h-3 mr-1" /> Verified</span>
         <button className="text-blue-600">View Reviews &rarr;</button>
      </div>
    </motion.div>
  );
}

function EmployerDetails({ employer, reviews, onClose }: { employer: Employer, reviews: Review[], onClose: () => void }) {
  const { user } = useAuthState();
  const [showRateModal, setShowRateModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const submitReview = async () => {
    if (!user) return;
    await addDoc(collection(db, 'reviews'), {
      reviewerId: user.uid,
      reviewerName: user.displayName || 'Anonymous',
      rating,
      comment,
      timestamp: Timestamp.now(),
      targetType: 'employer',
      targetId: employer.id
    });
    setShowRateModal(false);
    setComment('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        className="h-full w-full max-w-xl bg-white dark:bg-zinc-950 p-8 shadow-2xl overflow-y-auto"
      >
        <button onClick={onClose} className="mb-8 text-zinc-500 hover:text-zinc-900 dark:hover:text-white">&larr; Back to directory</button>
        
        <div className="flex items-start justify-between mb-8">
          <div>
            <h2 className="text-3xl font-extrabold mb-2">{employer.name}</h2>
            {employer.website && (
              <a href={employer.website} target="_blank" className="text-blue-600 flex items-center text-sm font-medium hover:underline">
                <Globe className="w-4 h-4 mr-1" /> Visit Website
              </a>
            )}
          </div>
          <button
            onClick={() => setShowRateModal(true)}
            className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl hover:bg-blue-100 transition-colors"
          >
            <Star className="w-6 h-6 fill-current" />
          </button>
        </div>

        <p className="text-zinc-500 mb-12 leading-relaxed">{employer.description}</p>

        <section>
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold">Community Ratings</h3>
            <span className="text-sm font-bold bg-zinc-100 dark:bg-zinc-800 px-3 py-1 rounded-full">{reviews.length} Reviews</span>
          </div>

          <div className="space-y-6">
            {reviews.map((rev) => (
              <div key={rev.id} className="p-6 bg-zinc-50 dark:bg-zinc-900 rounded-3xl border border-zinc-100 dark:border-zinc-800">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex text-yellow-400">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs text-zinc-400 font-medium uppercase tracking-widest">{formatDate(rev.timestamp?.toDate())}</span>
                </div>
                <p className="text-zinc-700 dark:text-zinc-300 italic mb-4 leading-relaxed">"{rev.comment}"</p>
                <p className="text-xs font-bold text-zinc-500">— {rev.reviewerName}</p>
              </div>
            ))}
            {reviews.length === 0 && (
              <div className="text-center py-20 bg-zinc-50 dark:bg-zinc-900 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800 text-zinc-400">
                <MessageSquarePlus className="w-12 h-12 mx-auto mb-4 opacity-20" />
                No reviews yet. Be the first to share your experience!
              </div>
            )}
          </div>
        </section>

        {showRateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
             <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-white dark:bg-zinc-900 w-full max-w-sm rounded-3xl p-8 shadow-2xl relative">
                <h3 className="text-xl font-bold mb-6 text-center">Rate Employer</h3>
                <div className="flex justify-center space-x-2 mb-8">
                  {[1,2,3,4,5].map((v) => (
                    <button key={v} onClick={() => setRating(v)} className={cn("transition-transform hover:scale-110", v <= rating ? "text-yellow-400" : "text-zinc-200 dark:text-zinc-800")}>
                      <Star className="w-10 h-10 fill-current" />
                    </button>
                  ))}
                </div>
                <textarea
                  placeholder="Share your experience (culture, management, etc.)..."
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none focus:ring-2 focus:ring-blue-500 mb-6 resize-none"
                />
                <div className="flex space-x-3">
                  <button onClick={submitReview} className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold">Submit</button>
                  <button onClick={() => setShowRateModal(false)} className="flex-1 py-3 text-zinc-500">Cancel</button>
                </div>
             </motion.div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
