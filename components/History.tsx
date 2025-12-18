import React from 'react';
import { HistoryItem } from '../types';
import { formatDate } from '../services/utils';

interface HistoryProps {
  history: HistoryItem[];
}

const History: React.FC<HistoryProps> = ({ history }) => {
  if (history.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <div className="text-4xl mb-4">📜</div>
        <p>Chưa có lịch sử học tập.</p>
        <p className="text-sm">Hãy chụp ảnh bài toán đầu tiên!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20">
      <h2 className="text-xl font-bold text-gray-800 mb-4 px-2">Nhật ký học tập</h2>
      {history.slice().reverse().map((item) => (
        <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex gap-4">
          <div className="w-20 h-20 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
             <img src={item.imageUri} alt="Thumbnail" className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
             <div className="flex justify-between items-start">
                <h3 className="font-semibold text-gray-800 truncate">
                    {item.subject === 'MATH' ? 'Bài tập Môn Toán' : 'Tình huống GDKTPL'}
                </h3>
                <span className="text-xs text-gray-400">{formatDate(item.timestamp)}</span>
             </div>
             <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                {/* Display summary from Socratic content */}
                {item.fullAnalysis.socratic_content 
                    ? item.fullAnalysis.socratic_content.replace(/[#*]/g, '').substring(0, 100) 
                    : "Đã phân tích thành công."}...
             </p>
             <div className="flex justify-between items-center mt-2">
                 <button className="text-xs text-indigo-600 font-medium hover:text-indigo-800">
                    Xem lại chi tiết
                 </button>
                 {item.rating && item.rating > 0 && (
                     <div className="flex text-yellow-400 text-xs">
                         {'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}
                     </div>
                 )}
             </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default History;