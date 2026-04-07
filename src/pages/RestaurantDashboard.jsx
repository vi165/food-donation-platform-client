import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000');

function CountdownTimer({ expiryAt, status }) {
  const [timeLeft, setTimeLeft] = useState('');
  const [isExpiringSoon, setIsExpiringSoon] = useState(false);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date();
      const expiry = new Date(expiryAt);
      const diff = expiry - now;

      if (status === 'expired' || diff <= 0) {
        setTimeLeft('EXPIRED');
        setIsExpired(true);
        return;
      }

      if (status === 'claimed') {
        setTimeLeft('Claimed');
        return;
      }

      const totalSeconds = Math.floor(diff / 1000);
      const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
      const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
      const s = (totalSeconds % 60).toString().padStart(2, '0');
      
      setTimeLeft(`${h}:${m}:${s}`);
      setIsExpiringSoon(totalSeconds < 600); // under 10 mins
    };

    calculateTime();
    const timer = setInterval(calculateTime, 1000);
    return () => clearInterval(timer);
  }, [expiryAt, status]);

  if (status === 'claimed') {
    return <span className="text-yellow-600 font-semibold">{timeLeft}</span>;
  }
  if (isExpired) {
    return <span className="text-red-600 font-bold">{timeLeft}</span>;
  }
  return <span className={`font-mono ${isExpiringSoon ? 'text-red-500 font-bold' : 'text-gray-700'}`}>{timeLeft} {isExpiringSoon && '(SOON)'}</span>;
}

export default function RestaurantDashboard() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    food_name: '', quantity: '', unit: 'portions', description: '', expiry_at: '', image_url: ''
  });

  useEffect(() => {
    if (!user || user.role !== 'restaurant') {
      navigate('/restaurant/login');
      return;
    }
    fetchListings();

    socket.on('listing:new', fetchListings);
    socket.on('listing:claimed', fetchListings);
    socket.on('listing:expired', fetchListings);

    return () => {
      socket.off('listing:new');
      socket.off('listing:claimed');
      socket.off('listing:expired');
    };
  }, [user]);

  const fetchListings = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/listings/mine');
      setListings(res.data);
    } catch (err) {
      toast.error('Failed to fetch listings');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/listings', formData);
      toast.success('Food listed successfully!');
      setIsModalOpen(false);
      fetchListings();
      setFormData({ food_name: '', quantity: '', unit: 'portions', description: '', expiry_at: '', image_url: ''});
    } catch (err) {
      toast.error('Failed to post listing');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/listings/${id}`);
      toast.success('Listing deleted');
      fetchListings();
    } catch (err) {
      toast.error('Delete failed');
    }
  };

  const handleExtend = async (id) => {
    try {
      await axios.patch(`http://localhost:5000/api/listings/${id}/extend`);
      toast.success('Extended by 30 mins');
      fetchListings();
    } catch (err) {
      toast.error('Failed to extend');
    }
  };

  const stats = {
    total: listings.length,
    available: listings.filter(l => l.status === 'available').length,
    claimedToday: listings.filter(l => l.status === 'claimed').length, // simplifies "today" logic
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-zomato">Restaurant Dashboard <span className="text-gray-900 text-lg font-normal ml-2">| {user?.name}</span></h1>
          <button onClick={handleLogout} className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded shadow-sm text-sm font-semibold transition">Logout</button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center">
            <dt className="text-sm font-medium text-gray-500 truncate">Total Posted</dt>
            <dd className="mt-1 text-4xl font-semibold text-gray-900">{stats.total}</dd>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center">
            <dt className="text-sm font-medium text-gray-500 truncate">Currently Available</dt>
            <dd className="mt-1 text-4xl font-semibold text-zomato">{stats.available}</dd>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center">
            <dt className="text-sm font-medium text-gray-500 truncate">Claimed Today</dt>
            <dd className="mt-1 text-4xl font-semibold text-green-600">{stats.claimedToday}</dd>
          </div>
        </div>

        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-900">Your Listings</h2>
          <button onClick={() => setIsModalOpen(true)} className="bg-zomato hover:bg-red-600 text-white px-6 py-2 rounded-lg shadow font-medium transition flex items-center">
            + Post Surplus Food
          </button>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Food Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expiry</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {listings.map(listing => (
                <tr key={listing.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{listing.food_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{listing.quantity} {listing.unit}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <CountdownTimer expiryAt={listing.expiry_at} status={listing.status} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${listing.status === 'available' ? 'bg-green-100 text-green-800' : 
                        listing.status === 'claimed' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                      {listing.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                    <button onClick={() => handleExtend(listing.id)} className="text-blue-600 hover:text-blue-900 font-semibold disabled:text-gray-300" disabled={listing.status !== 'available'}>+30 Min</button>
                    <button onClick={() => handleDelete(listing.id)} className="text-red-600 hover:text-red-900 font-semibold disabled:text-gray-300" disabled={listing.status === 'claimed'}>Delete</button>
                  </td>
                </tr>
              ))}
              {listings.length === 0 && (
                <tr><td colSpan="5" className="px-6 py-10 text-center text-gray-500">No surplus food listed yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
            <h3 className="text-2xl font-bold mb-4">Post Food</h3>
            <form onSubmit={handlePostSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Food Name</label>
                <input type="text" required className="mt-1 w-full border border-gray-300 rounded-md p-2" value={formData.food_name} onChange={e => setFormData({...formData, food_name: e.target.value})} />
              </div>
              <div className="flex space-x-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700">Quantity</label>
                  <input type="number" required className="mt-1 w-full border border-gray-300 rounded-md p-2" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})} />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700">Unit</label>
                  <select className="mt-1 w-full border border-gray-300 rounded-md p-2" value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})}>
                    <option value="portions">Portions</option>
                    <option value="kg">Kg</option>
                    <option value="litres">Litres</option>
                    <option value="boxes">Boxes</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea required className="mt-1 w-full border border-gray-300 rounded-md p-2" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}></textarea>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Expiry Time</label>
                <input type="datetime-local" required className="mt-1 w-full border border-gray-300 rounded-md p-2" value={formData.expiry_at} onChange={e => setFormData({...formData, expiry_at: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Image URL (Optional)</label>
                <input type="url" className="mt-1 w-full border border-gray-300 rounded-md p-2" value={formData.image_url} onChange={e => setFormData({...formData, image_url: e.target.value})} />
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded-md text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-zomato text-white rounded-md hover:bg-red-600">Post Surplus</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
