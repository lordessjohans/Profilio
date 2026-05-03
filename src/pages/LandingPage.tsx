import React from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Share2, Star, UserCheck } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';
import { useAuthState } from '../hooks/useAuthState';

export default function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuthState();

  const handleStart = async () => {
    if (user) {
      navigate('/dashboard');
    } else {
      try {
        await signInWithGoogle();
        navigate('/dashboard');
      } catch (error) {
        console.error('Sign in failed', error);
      }
    }
  };

  return (
    <div className="relative overflow-hidden pt-16 pb-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="lg:grid lg:grid-cols-12 lg:gap-8">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="sm:text-center md:max-w-2xl md:mx-auto lg:col-span-6 lg:text-left"
          >
            <h1>
              <span className="block text-sm font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                Revolutionize your career
              </span>
              <span className="mt-1 block text-4xl tracking-tight font-extrabold sm:text-5xl xl:text-6xl">
                <span className="block text-zinc-900 dark:text-white">Your Professional</span>
                <span className="block text-blue-600 dark:text-blue-500">Digital Identity</span>
              </span>
            </h1>
            <p className="mt-3 text-base text-zinc-500 dark:text-zinc-400 sm:mt-5 sm:text-xl lg:text-lg xl:text-xl">
              Create a stunning online portfolio and CV in minutes. Get references, ratings, and insights into employers from a community of professionals.
            </p>
            <div className="mt-8 sm:max-w-lg sm:mx-auto sm:text-center lg:text-left lg:mx-0">
              <button
                id="cta-start"
                onClick={handleStart}
                className="inline-flex items-center px-8 py-3 border border-transparent text-base font-medium rounded-full text-white bg-blue-600 hover:bg-blue-700 md:py-4 md:text-lg md:px-10 transition-all transform hover:scale-105 shadow-lg"
              >
                Get Started
              </button>
            </div>
          </motion.div>
          
          <div className="mt-12 relative sm:max-w-lg sm:mx-auto lg:mt-0 lg:max-w-none lg:mx-0 lg:col-span-6 lg:flex lg:items-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="relative mx-auto w-full rounded-lg shadow-2xl lg:max-w-md overflow-hidden bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
            >
              <div className="p-8">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                    <UserCheck className="text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-zinc-900 dark:text-white">Alex Rivera</h3>
                    <p className="text-sm text-zinc-500">Senior Product Designer</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded w-3/4"></div>
                  <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded w-full"></div>
                  <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded w-5/6"></div>
                </div>
                <div className="mt-8 pt-6 border-t border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
                  <div className="flex space-x-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star key={i} className="w-4 h-4 text-yellow-400 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs font-medium text-zinc-400 uppercase tracking-widest">4.9 Rating</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="mt-24 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard 
            icon={<Briefcase />}
            title="CV Creator"
            description="Easy to use editor with real-time preview and AI writing assistance."
          />
          <FeatureCard 
            icon={<Share2 />}
            title="Share Anywhere"
            description="Get a personal link or connect your custom domain to showcase your work."
          />
          <FeatureCard 
            icon={<Star />}
            title="Peer Ratings"
            description="Build trust with verified references and ratings from past employers and colleagues."
          />
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100 dark:border-zinc-800 hover:border-blue-500 transition-colors">
      <div className="w-12 h-12 bg-blue-50 dark:bg-zinc-800 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">{title}</h3>
      <p className="text-zinc-500 dark:text-zinc-400">{description}</p>
    </div>
  );
}
