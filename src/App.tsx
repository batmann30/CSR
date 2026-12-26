import React, { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SchemaViewerModal } from './components/SchemaViewerModal';
import { ScheduleVIICategoriesModal } from './components/ScheduleVIICategoriesModal';
import { AccountsCredentialsModal } from './components/AccountsCredentialsModal';
import { RegulatoryInfoModal, RegulatoryTopic } from './components/RegulatoryInfoModal';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { NgoDashboard } from './pages/NgoDashboard';
import { CorporateDashboard } from './pages/CorporateDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { Category } from './types';
import { api } from './api';
import { BG_3D_SCULPTURE } from './utils/media';

function MainApp() {
  // Navigation State
  const [currentView, setCurrentView] = useState<string>('landing');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>(undefined);

  // Modals
  const [isSchemaOpen, setIsSchemaOpen] = useState(false);
  const [isScheduleVIIOpen, setIsScheduleVIIOpen] = useState(false);
  const [isCredentialsOpen, setIsCredentialsOpen] = useState(false);
  const [regulatoryTopic, setRegulatoryTopic] = useState<RegulatoryTopic | null>(null);

  // Global Categories cache
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    api.projects.getCategories()
      .then((res) => setCategories(res.categories))
      .catch((err) => console.error('Failed to load categories:', err));
  }, []);

  const handleNavigate = (view: string, id?: string) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (view === 'project-detail' && id) {
      setActiveProjectId(id);
      setCurrentView('project-detail');
    } else if (view === 'explore') {
      if (id) setSelectedCategoryId(id);
      else setSelectedCategoryId(undefined);
      setCurrentView('explore');
    } else {
      setCurrentView(view);
    }
  };

  const handleSelectCategoryFromModal = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setCurrentView('explore');
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-stone-50 text-stone-900 selection:bg-emerald-100 selection:text-emerald-900 font-sans overflow-x-clip">
      {/* Transparent Ambient 3D Sculptural Background Layer */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none flex items-center justify-center"
      >
        <img
          src={BG_3D_SCULPTURE}
          alt=""
          className="csr-bg-float w-[1100px] max-w-[95vw] h-auto object-contain opacity-[0.16] mix-blend-multiply translate-x-[14%] -translate-y-[4%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-stone-50/30 via-transparent to-stone-50/60" />
      </div>

      {/* Top Navbar */}
      <Navbar
        currentView={currentView}
        onNavigate={handleNavigate}
        onOpenSchema={() => setIsSchemaOpen(true)}
        onOpenScheduleVII={() => setIsScheduleVIIOpen(true)}
        onOpenCredentials={() => setIsCredentialsOpen(true)}
      />

      {/* Main Content Router */}
      <main className="relative z-10 flex-1">
        {currentView === 'landing' && (
          <LandingPage
            onNavigate={handleNavigate}
            onOpenScheduleVII={() => setIsScheduleVIIOpen(true)}
            onOpenSchema={() => setIsSchemaOpen(true)}
          />
        )}

        {currentView === 'auth' && (
          <AuthPage
            onSuccessNavigate={(targetRole) => {
              if (targetRole === 'admin-dashboard') setCurrentView('admin-dashboard');
              else if (targetRole === 'corporate-dashboard' || targetRole === 'corporate') setCurrentView('corporate-dashboard');
              else if (targetRole === 'ngo-dashboard' || targetRole === 'ngo') setCurrentView('ngo-dashboard');
              else handleNavigate('landing');
            }}
          />
        )}

        {currentView === 'ngo-dashboard' && (
          <NgoDashboard
            onNavigate={handleNavigate}
            categories={categories}
          />
        )}

        {(currentView === 'corporate-dashboard' || currentView === 'explore') && (
          <CorporateDashboard
            onNavigate={handleNavigate}
            categories={categories}
            initialCategoryId={selectedCategoryId}
          />
        )}

        {currentView === 'admin-dashboard' && (
          <AdminDashboard
            onNavigate={handleNavigate}
            categories={categories}
          />
        )}

        {currentView === 'project-detail' && activeProjectId && (
          <ProjectDetailPage
            projectId={activeProjectId}
            onNavigate={handleNavigate}
            categories={categories}
          />
        )}
      </main>

      {/* Footer */}
      <Footer
        onOpenScheduleVII={() => setIsScheduleVIIOpen(true)}
        onOpenSchema={() => setIsSchemaOpen(true)}
        onOpenRegulatoryTopic={(topic) => setRegulatoryTopic(topic)}
      />

      {/* Modals */}
      <SchemaViewerModal
        isOpen={isSchemaOpen}
        onClose={() => setIsSchemaOpen(false)}
      />

      <ScheduleVIICategoriesModal
        isOpen={isScheduleVIIOpen}
        onClose={() => setIsScheduleVIIOpen(false)}
        categories={categories}
        onSelectCategory={handleSelectCategoryFromModal}
      />

      <AccountsCredentialsModal
        isOpen={isCredentialsOpen}
        onClose={() => setIsCredentialsOpen(false)}
        onNavigate={handleNavigate}
      />

      <RegulatoryInfoModal
        topic={regulatoryTopic}
        onClose={() => setRegulatoryTopic(null)}
        onExplore={() => handleNavigate('explore')}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <MainApp />
      </ToastProvider>
    </AuthProvider>
  );
}
