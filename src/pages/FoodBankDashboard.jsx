import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const socket = io('http://localhost:5000');

function FoodBankDashboard() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'map'
  const [listings, setListings] = useState([]);
  const [claims, setClaims] = useState([]);
  const [radius, setRadius] = useState(5); // distance radius filter

  useEffect(() => {
    if (!user || user.role !== 'foodbank') {
      navigate('/foodbank/login');
      return;
    }
    fetchData();

    socket.on('listing:new', (data) => {
      toast('🍽️ New food available nearby!', { icon: '📢' });
      fetchData();
    });
    socket.on('listing:claimed', fetchData);
    socket.on('listing:expired', fetchData);

    return () => {
      socket.off('listing:new');
      socket.off('listing:claimed');
      socket.off('listing:expired');
    };
  }, [user]);

  const fetchData = async () => {
    try {
      const [listingsRes, claimsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/listings/available'),
        axios.get('http://localhost:5000/api/claims/mine')
      ]);
      setListings(listingsRes.data);
      setClaims(claimsRes.data);
    } catch (err) {
      toast.error('Failed to load data');
    }
  };

  const handleClaim = async (listingId) => {
    try {
      await axios.post(`http://localhost:5000/api/claims/${listingId}`);
      toast.success('Successfully claimed food!');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to claim');
    }
  };

  const handlePickup = async (claimId) => {
    try {
      await axios.patch(`http://localhost:5000/api/claims/${claimId}/pickup`);
      toast.success('Marked as picked up!');
      fetchData();
    } catch (err) {
      toast.error('Update failed');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Filter listings by roughly selected radius (mock distance value is attached by DB query or manually assigned)
  // Distance is dynamically injected by the backend during GET request
  const filteredListings = listings.filter(l => (l.distance || 0) <= radius);

  // Use a fallback coordinate for map if foodbank lat/lng missing. DB Seed uses Chennai ~13.0, 80.2
  const center = [13.0, 80.2];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-gray-900 shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center text-white">
          <h1 className="text-2xl font-bold">Food Bank Dashboard <span className="text-gray-300 text-lg font-normal ml-2">| {user?.name}</span></h1>
          <div className="flex items-center gap-4">
            <button onClick={handleLogout} className="bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded text-sm font-semibold transition">Logout</button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Top Filters & Tabs */}
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 space-y-4 sm:space-y-0">
          <div className="flex bg-white rounded-lg shadow-sm border border-gray-200 p-1">
            <button onClick={() => setActiveTab('list')} className={`px-4 py-2 text-sm font-medium rounded-md ${activeTab === 'list' ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-700'}`}>List View</button>
            <button onClick={() => setActiveTab('map')} className={`px-4 py-2 text-sm font-medium rounded-md ${activeTab === 'map' ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-700'}`}>Map View</button>
          </div>

          <div className="flex items-center space-x-3 bg-white p-3 rounded-lg shadow-sm border border-gray-200">
            <span className="text-sm font-medium text-gray-700">Radius Filter:</span>
            <select className="border border-gray-300 rounded text-sm p-1" value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
              <option value={1}>1 km</option>
              <option value={3}>3 km</option>
              <option value={5}>5 km</option>
              <option value={10}>10 km</option>
              <option value={50}>50 km</option>
            </select>
          </div>
        </div>

        {/* Content Area */}
        {activeTab === 'list' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredListings.map(listing => (
              <div key={listing.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
                <div className="h-48 bg-gray-200 overflow-hidden">
                   <img src={listing.image_url || 'https://images.unsplash.com/photo-1493770348161-369560ae357d?w=500'} alt={listing.food_name} className="w-full h-full object-cover" />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-bold text-gray-900">{listing.food_name}</h3>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {listing.distance} km
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mb-1">{listing.restaurant_name}</p>
                  <p className="text-sm font-semibold text-gray-700 mb-4">{listing.quantity} {listing.unit}</p>
                  
                  <div className="mt-auto pt-4 flex justify-between items-center border-t border-gray-100">
                     <div className="text-sm">
                       Expiring: <br/> <span className="font-mono text-zomato font-bold">{new Date(listing.expiry_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                     </div>
                     <button onClick={() => handleClaim(listing.id)} className="bg-gray-900 hover:bg-gray-800 text-white px-4 py-2 rounded shadow text-sm font-semibold transition">
                       Claim Now
                     </button>
                  </div>
                </div>
              </div>
            ))}
            {filteredListings.length === 0 && (
              <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl shadow-sm border border-gray-100">
                No surplus food available nearby right now.
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 h-[600px] w-full">
            <MapContainer center={center} zoom={12} className="h-full w-full rounded-lg">
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {filteredListings.map(listing => (
                 <Marker key={listing.id} position={[listing.lat || 13.0, listing.lng || 80.2]}>
                   <Popup>
                     <div className="text-center font-sans">
                        <strong className="text-gray-900">{listing.food_name}</strong><br/>
                        {listing.quantity} {listing.unit} <br/>
                        <button onClick={() => handleClaim(listing.id)} className="mt-2 bg-gray-900 text-white text-xs px-3 py-1 rounded w-full">Claim</button>
                     </div>
                   </Popup>
                 </Marker>
              ))}
            </MapContainer>
          </div>
        )}

        {/* My Claims List Section */}
        <div className="mt-12 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200">
            <h3 className="text-lg leading-6 font-medium text-gray-900">My Claims</h3>
          </div>
          <table className="min-w-full divide-y divide-gray-200">
             <thead className="bg-gray-50">
               <tr>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Food</th>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Restaurant</th>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Claimed At</th>
                 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                 <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
               </tr>
             </thead>
             <tbody className="bg-white divide-y divide-gray-200">
               {claims.map(claim => (
                 <tr key={claim.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{claim.food_name} ({claim.quantity} {claim.unit})</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{claim.restaurant_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(claim.claimed_at).toLocaleString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                        ${claim.pickup_status === 'picked_up' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                        {claim.pickup_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {claim.pickup_status === 'pending' && (
                        <button onClick={() => handlePickup(claim.id)} className="text-indigo-600 hover:text-indigo-900 font-semibold">Mark Picked Up</button>
                      )}
                    </td>
                 </tr>
               ))}
               {claims.length === 0 && (
                 <tr><td colSpan="5" className="px-6 py-10 text-center text-gray-500">No claims yet.</td></tr>
               )}
             </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

export default FoodBankDashboard;
