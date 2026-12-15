import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header';
import { Modal } from './components/Modal';
import { MobileBottomNav, Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/Toast';
import { AppProvider, useApp } from './context/AppContext';
import { Dashboard } from './pages/Dashboard';
import { Marketplace } from './pages/Marketplace';
import { MentorDesk } from './pages/MentorDesk';
import { Sessions } from './pages/Sessions';
import { Wallet } from './pages/Wallet';

function AppShell() {
  const { resetDemoData } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const handleConfirmReset = () => {
    resetDemoData();
    setResetModalOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#171717]">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onRequestReset={() => setResetModalOpen(true)}
      />

      <div className="flex min-h-screen flex-col lg:pl-[250px]">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 pb-20 lg:px-8 lg:py-8 lg:pb-10">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="/sessions" element={<Sessions />} />
            <Route path="/mentor-desk" element={<MentorDesk />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      <MobileBottomNav />
      <ToastContainer />

      <Modal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Reset Demo Data"
        subtitle="Restore original SkillSwap state"
        footer={
          <>
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#171717] hover:bg-[#F8F9FA]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="rounded-md bg-[#DC2626] px-4 py-2 text-sm font-medium text-white hover:bg-[#b91c1c]"
            >
              Reset All Data
            </button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[#525252]">
          This will clear all bookings, ledger transactions, ratings, and custom offers in{' '}
          <span className="font-mono text-xs text-[#171717]">localStorage</span>, restoring all 4 demo members to their starting balance of{' '}
          <strong className="text-[#171717]">10 credits</strong> and regenerating fresh future slots.
        </p>
      </Modal>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
