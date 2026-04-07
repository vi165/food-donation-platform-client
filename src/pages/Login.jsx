import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

export default function Login({ role }) {
  const [isRegistering, setIsRegistering] = useState(false);
  
  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123'); // seed password or blank
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const isRestaurant = role === 'Restaurant';
  const roleCode = isRestaurant ? 'restaurant' : 'foodbank';
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isRegistering 
        ? `http://localhost:5000/api/auth/${roleCode}/register`
        : `http://localhost:5000/api/auth/${roleCode}/login`;

      const payload = isRegistering 
        ? { name, contact_email: email, password, phone, address }
        : { contact_email: email, password };

      const res = await axios.post(endpoint, payload);
      login(res.data.user, res.data.token);
      toast.success(isRegistering ? `Registered and logged in as ${res.data.user.name}` : `Logged in as ${res.data.user.name}`);
      navigate(`/${roleCode}/dashboard`);
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Authentication failed');
    }
  };

  // Mock emails from seeds for convenience
  const demoEmail = isRestaurant ? 'a2b@example.com' : 'feedchennai@example.com';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white p-8 border border-gray-200 rounded-xl shadow-sm relative">
        <button 
          onClick={() => navigate('/')} 
          className="absolute top-4 left-4 text-gray-500 hover:text-gray-900 transition flex items-center text-sm font-medium"
        >
          &larr; Back
        </button>
        
        <h2 className="text-3xl font-bold text-gray-900 mb-2 text-center mt-6">
          {role} {isRegistering ? 'Sign Up' : 'Login'}
        </h2>
        
        <p className="text-center text-sm text-gray-500 mb-6">
          {isRegistering ? 'Create a new account' : 'Welcome back'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegistering && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700">Display Name</label>
                <input 
                  type="text" required value={name} onChange={(e)=>setName(e.target.value)}
                  placeholder="e.g. A2B Adyar"
                  className="mt-1 w-full border border-gray-300 rounded-md shadow-sm px-4 py-2 focus:ring-zomato focus:border-zomato"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Phone</label>
                <input 
                  type="text" required value={phone} onChange={(e)=>setPhone(e.target.value)}
                  className="mt-1 w-full border border-gray-300 rounded-md shadow-sm px-4 py-2 focus:ring-zomato focus:border-zomato"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Address</label>
                <input 
                  type="text" required value={address} onChange={(e)=>setAddress(e.target.value)}
                  className="mt-1 w-full border border-gray-300 rounded-md shadow-sm px-4 py-2 focus:ring-zomato focus:border-zomato"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700">Email Address</label>
            <input 
              type="email" required value={email} onChange={(e)=>setEmail(e.target.value)}
              placeholder={`Try ${demoEmail}`}
              className="mt-1 w-full border border-gray-300 rounded-md shadow-sm px-4 py-2 focus:ring-zomato focus:border-zomato"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input 
              type="password" required value={password} onChange={(e)=>setPassword(e.target.value)}
              className="mt-1 w-full border border-gray-300 rounded-md shadow-sm px-4 py-2 focus:ring-zomato focus:border-zomato"
            />
          </div>
          <button 
            type="submit" 
            className={`w-full py-3 px-4 text-white font-semibold rounded-md shadow transition mt-6 ${isRestaurant ? 'bg-zomato hover:bg-red-600' : 'bg-gray-900 hover:bg-gray-800'}`}
          >
            {isRegistering ? 'Sign Up' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          {isRegistering ? "Already have an account?" : "Don't have an account?"}
          <button 
            onClick={() => setIsRegistering(!isRegistering)}
            className="ml-2 font-medium text-zomato hover:text-red-700"
          >
            {isRegistering ? 'Sign In' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
}
