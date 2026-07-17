import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const BackButton = React.memo(() => {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate(-1)}
      className="flex items-center gap-2 px-3.5 py-1.5 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all shadow-xs cursor-pointer mb-4 no-print print:hidden"
    >
      <ArrowLeft className="h-4 w-4 text-slate-500" />
      Back
    </button>
  );
});

BackButton.displayName = 'BackButton';

export default BackButton;
