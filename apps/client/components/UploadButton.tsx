'use client';

import { useState, useRef } from 'react';
import { Plus, Image, FileText, Video, Music, FileSpreadsheet, Upload } from 'lucide-react';

interface UploadButtonProps {
  onUpload: (fileUrl: string, fileName: string, fileType: string) => void;
  disabled?: boolean;
}

interface UploadOption {
  id: string;
  label: string;
  icon: React.ReactNode;
  accept: string;
  color: string;
}

const uploadOptions: UploadOption[] = [
  {
    id: 'image',
    label: 'Upload Image',
    icon: <Image size={20} />,
    accept: 'image/*',
    color: 'from-blue-500 to-cyan-600'
  },
  {
    id: 'csv',
    label: 'Upload CSV',
    icon: <FileSpreadsheet size={20} />,
    accept: '.csv',
    color: 'from-green-500 to-emerald-600'
  },
  {
    id: 'video',
    label: 'Upload Video',
    icon: <Video size={20} />,
    accept: 'video/*',
    color: 'from-purple-500 to-pink-600'
  },
  {
    id: 'audio',
    label: 'Upload Audio',
    icon: <Music size={20} />,
    accept: 'audio/*',
    color: 'from-orange-500 to-red-600'
  },
  {
    id: 'document',
    label: 'Upload Document',
    icon: <FileText size={20} />,
    accept: '.pdf,.doc,.docx,.txt',
    color: 'from-red-500 to-rose-600'
  }
];

export default function UploadButton({ onUpload, disabled = false }: UploadButtonProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      // Get auth token from localStorage
      const token = localStorage.getItem('token');
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'x-auth-token': token || '',
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const result = await response.json();
      
      if (result.success) {
        onUpload(result.url, result.original_name, result.resource_type);
        setIsExpanded(false);
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleOptionClick = (option: UploadOption) => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = option.accept;
      fileInputRef.current.click();
    }
  };

  return (
    <div className="relative">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileSelect}
        disabled={disabled || isUploading}
      />

      {/* Main upload button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        disabled={disabled || isUploading}
        className={`
          relative z-10 flex items-center justify-center w-12 h-12 rounded-full
          bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700
          text-white shadow-lg hover:shadow-xl transition-all duration-300 ease-out
          ${isExpanded ? 'scale-110 rotate-45' : 'scale-100 rotate-0'}
          ${disabled || isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'}
        `}
      >
        {isUploading ? (
          <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
        ) : (
          <Plus size={24} />
        )}
      </button>

                   {/* Expanded options */}
             {isExpanded && (
               <div className="absolute bottom-16 left-0 mb-2">
                 <div className="bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-sm border border-gray-700/50 rounded-xl p-3 shadow-2xl">
                   <div className="grid grid-cols-2 gap-2">
                     {uploadOptions.map((option, index) => (
                       <button
                         key={option.id}
                         onClick={() => handleOptionClick(option)}
                         disabled={disabled || isUploading}
                         className={`
                           flex items-center space-x-2 px-3 py-2 rounded-lg text-white
                           bg-gradient-to-r ${option.color} shadow-lg hover:shadow-xl
                           transform transition-all duration-200 ease-out
                           ${disabled || isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105 hover:brightness-110'}
                         `}
                         style={{
                           animationDelay: `${index * 50}ms`,
                         }}
                       >
                         <div className="flex-shrink-0">
                           {option.icon}
                         </div>
                         <span className="font-medium text-sm whitespace-nowrap">
                           {option.label}
                         </span>
                       </button>
                     ))}
                   </div>
                 </div>
               </div>
             )}

      {/* Backdrop to close when clicking outside */}
      {isExpanded && (
        <div
          className="fixed inset-0 z-0"
          onClick={() => setIsExpanded(false)}
        />
      )}
    </div>
  );
}