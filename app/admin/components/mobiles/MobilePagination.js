// app/components/MobilePagination.js
import React from 'react';

const MobilePagination = ({ pagination, onPageChange }) => {
  // Generate pagination buttons
  const getPaginationButtons = () => {
    const buttons = [];
    const { page, totalPages } = pagination;
    
    // Always show first page
    if (totalPages > 0) {
      buttons.push(1);
    }
    
    // Calculate range around current page
    let start = Math.max(2, page - 1);
    let end = Math.min(totalPages - 1, page + 1);
    
    // Add ellipsis if needed
    if (start > 2) {
      buttons.push('...');
    }
    
    // Add pages around current page
    for (let i = start; i <= end; i++) {
      if (i !== 1 && i !== totalPages) {
        buttons.push(i);
      }
    }
    
    // Add ellipsis if needed
    if (end < totalPages - 1) {
      buttons.push('...');
    }
    
    // Always show last page
    if (totalPages > 1) {
      buttons.push(totalPages);
    }
    
    return buttons;
  };

  if (pagination.totalPages <= 1) {
    return null;
  }

  return (
    <div className="flex flex-col sm:flex-row justify-between items-center mt-8 gap-4 bg-white p-4 rounded-lg shadow border border-gray-200">
      <div className="text-sm text-gray-700">
        Page <span className="font-semibold">{pagination.page}</span> of <span className="font-semibold">{pagination.totalPages}</span>
      </div>
      <div className="flex items-center space-x-1">
        <button
          onClick={() => onPageChange(1)}
          disabled={pagination.page === 1}
          className={`px-3 py-2 text-sm border rounded-lg ${
            pagination.page === 1 
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
              : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'
          }`}
        >
          First
        </button>
        <button
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={pagination.page === 1}
          className={`px-3 py-2 text-sm border rounded-lg ${
            pagination.page === 1 
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
              : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'
          }`}
        >
          Previous
        </button>
        
        {getPaginationButtons().map((pageNum, index) => (
          pageNum === '...' ? (
            <span key={`ellipsis-${index}`} className="px-3 py-2 text-gray-500">...</span>
          ) : (
            <button
              key={pageNum}
              onClick={() => onPageChange(pageNum)}
              className={`px-3 py-2 text-sm border rounded-lg ${
                pagination.page === pageNum 
                  ? 'bg-blue-500 text-white border-blue-500' 
                  : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'
              }`}
            >
              {pageNum}
            </button>
          )
        ))}
        
        <button
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={pagination.page === pagination.totalPages}
          className={`px-3 py-2 text-sm border rounded-lg ${
            pagination.page === pagination.totalPages
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
              : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'
          }`}
        >
          Next
        </button>
        <button
          onClick={() => onPageChange(pagination.totalPages)}
          disabled={pagination.page === pagination.totalPages}
          className={`px-3 py-2 text-sm border rounded-lg ${
            pagination.page === pagination.totalPages
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
              : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'
          }`}
        >
          Last
        </button>
      </div>
    </div>
  );
};

export default MobilePagination;