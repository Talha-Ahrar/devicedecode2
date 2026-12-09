import { useState, useEffect } from 'react';
import { debounce } from 'lodash';

const MobileSearch = ({ selectedMobile, setSelectedMobile }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedMobileDetails, setSelectedMobileDetails] = useState(null);

  // Fetch mobile search results
  const fetchMobiles = async (query) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }
    
    setIsLoading(true);
    
    try {
      console.log('Searching for:', query);
      const response = await fetch(`/api/userapi/mobiles/search?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      
      console.log('Search response:', data);
      
      if (data.status === 'success' && Array.isArray(data.mobiles)) {
        setSearchResults(data.mobiles);
        setShowDropdown(data.mobiles.length > 0);
      } else {
        console.error('Invalid search response format:', data);
        setSearchResults([]);
        setShowDropdown(false);
      }
    } catch (error) {
      console.error('Error searching mobiles:', error);
      setSearchResults([]);
      setShowDropdown(false);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Debounced search function
  const debouncedSearch = debounce((query) => {
    fetchMobiles(query);
  }, 300);

  // Handle search input change
  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    debouncedSearch(query);
  };

  // Handle mobile selection
  const handleSelectMobile = (mobile) => {
    console.log('Selected mobile:', mobile);
    setSelectedMobile(mobile._id);
    setSelectedMobileDetails(mobile);
    setShowDropdown(false);
    setSearchQuery(`${mobile.brand} ${mobile.model}`);
  };

  // Fetch mobile details when selectedMobile changes (for initial load)
  useEffect(() => {
    const fetchSelectedMobileDetails = async () => {
      if (selectedMobile) {
        try {
          console.log('Fetching details for mobile ID:', selectedMobile);
          const response = await fetch(`/api/userapi/mobiles/${selectedMobile}`);
          const data = await response.json();
          
          console.log('Mobile details response:', data);
          
          if (data.status === 'success' && data.mobile) {
            setSelectedMobileDetails(data.mobile);
            setSearchQuery(`${data.mobile.brand} ${data.mobile.model}`);
          } else {
            console.error('Invalid mobile details response:', data);
          }
        } catch (error) {
          console.error('Error fetching mobile details:', error);
        }
      }
    };

    if (selectedMobile && !selectedMobileDetails) {
      fetchSelectedMobileDetails();
    }
  }, [selectedMobile, selectedMobileDetails]);

  return (
    <div className="mb-6 relative">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Select Mobile
      </label>
      <div className="relative">
        <input
          type="text"
          placeholder="Search by brand or model name..."
          value={searchQuery}
          onChange={handleSearchChange}
          onFocus={() => searchQuery.length >= 2 && setShowDropdown(true)}
          className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <svg className="animate-spin h-5 w-5 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
        )}
      </div>
      
      {/* Search Results Dropdown */}
      {showDropdown && (
        <div className="absolute z-10 mt-1 w-full bg-white shadow-lg rounded-md border max-h-60 overflow-y-auto">
          {searchResults.length > 0 ? (
            <ul>
              {searchResults.map((mobile) => (
                <li
                  key={mobile._id}
                  className="px-4 py-2 hover:bg-blue-50 cursor-pointer"
                  onClick={() => handleSelectMobile(mobile)}
                >
                  <div className="font-medium">{mobile.brand} {mobile.model}</div>
                  <div className="text-xs text-gray-500">ID: {mobile._id}</div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-4 py-2 text-sm text-gray-500">No results found</div>
          )}
        </div>
      )}
      
      {/* Selected Mobile Details */}
      {selectedMobileDetails && (
        <div className="mt-2 p-3 bg-blue-50 rounded-md">
          <div className="flex justify-between">
            <div>
              <p className="font-medium">{selectedMobileDetails.brand} {selectedMobileDetails.model}</p>
              <p className="text-xs text-gray-600">ID: {selectedMobileDetails._id}</p>
            </div>
            <button 
              type="button"
              onClick={() => {
                setSelectedMobile('');
                setSelectedMobileDetails(null);
                setSearchQuery('');
              }}
              className="text-sm text-red-600 hover:text-red-800"
            >
              ✕ Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileSearch;