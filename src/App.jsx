import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useEffect, useState } from 'react';

import Login from './pages/Login';
import RestaurantDashboard from './pages/RestaurantDashboard';
import FoodBankDashboard from './pages/FoodBankDashboard';

const LandingPage = () => {
    return (
        <div className="relative min-h-screen overflow-hidden bg-gray-900 font-sans selection:bg-rose-500 selection:text-white">
            {/* Background Gradients */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-0 -left-4 w-96 h-96 bg-rose-600 rounded-full mix-blend-multiply filter blur-[128px] opacity-70 animate-pulse"></div>
                <div className="absolute top-0 -right-4 w-96 h-96 bg-yellow-500 rounded-full mix-blend-multiply filter blur-[128px] opacity-70 animate-pulse" style={{animationDelay: '2s'}}></div>
                <div className="absolute -bottom-8 left-20 w-96 h-96 bg-red-600 rounded-full mix-blend-multiply filter blur-[128px] opacity-70 animate-pulse" style={{animationDelay: '4s'}}></div>
            </div>

            {/* Navbar Placeholder */}
            <div className="relative z-10 w-full flex justify-between items-center px-10 py-6">
                <div className="text-3xl font-extrabold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-red-600 drop-shadow-md">
                    FoodShare.
                </div>
            </div>

            {/* Main Content */}
            <div className="relative z-10 flex flex-col items-center justify-center min-h-[80vh] px-4">
                <div className="max-w-4xl text-center space-y-8 glassmorphism p-12 rounded-[2.5rem]">
                    <div className="inline-block px-4 py-1.5 rounded-full border border-gray-700 bg-gray-800/50 backdrop-blur-md text-sm font-medium text-gray-300 mb-4 tracking-wide uppercase shadow-sm">
                        Zero Waste Initiative
                    </div>
                    
                    <h1 className="text-6xl sm:text-8xl font-black text-white tracking-tight leading-[1.1]">
                        Don't let <span className="text-transparent bg-clip-text bg-gradient-to-br from-rose-400 to-red-600">good food</span> go to waste.
                    </h1>
                    
                    <p className="text-xl sm:text-2xl text-gray-400 font-medium max-w-2xl mx-auto leading-relaxed">
                        Instantly connect your surplus from busy restaurant services directly to thousands of NGOs and Food Banks saving lives globally.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-6 pt-8">
                        <Link to="/restaurant/login" className="group relative w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-rose-500 to-red-600 text-white font-bold text-lg rounded-2xl shadow-xl shadow-red-500/20 hover:shadow-red-500/40 hover:-translate-y-1 transition-all duration-300 overflow-hidden">
                            <span className="relative z-10">I'm a Restaurant</span>
                            <div className="absolute inset-0 h-full w-full bg-white/20 scale-x-0 group-hover:scale-x-100 transform origin-left transition-transform duration-300 rounded-2xl"></div>
                        </Link>
                        
                        <Link to="/foodbank/login" className="w-full sm:w-auto px-8 py-4 bg-gray-800/80 backdrop-blur-md border border-gray-700 text-white font-bold text-lg rounded-2xl hover:bg-gray-700/80 hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
                            I'm a Food Bank
                        </Link>
                    </div>
                </div>
            </div>
            
            <style>{`
                .glassmorphism {
                    background: rgba(17, 24, 39, 0.4);
                    backdrop-filter: blur(20px);
                    -webkit-backdrop-filter: blur(20px);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
                }
            `}</style>
        </div>
    );
};

function App() {
  return (
    <Router>
      <Toaster position="top-right" toastOptions={{ style: { background: '#1f2937', color: '#fff' } }} />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/restaurant/login" element={<Login role="Restaurant" />} />
        <Route path="/foodbank/login" element={<Login role="Food Bank" />} />
        <Route path="/restaurant/dashboard" element={<RestaurantDashboard />} />
        <Route path="/foodbank/dashboard" element={<FoodBankDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
