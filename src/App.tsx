/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { DB } from "./lib/db";
import { UserRole, Hospital, UserProfile } from "./types";
import { LANGUAGES, getRTL, translate, COUNTRIES } from "./lib/i18n";
import SuperAdminPanel from "./components/SuperAdminPanel";
import PatientManagement from "./components/PatientManagement";
import ClinicalModules from "./components/ClinicalModules";
import SupportModules from "./components/SupportModules";
import DashboardHome from "./components/DashboardHome";
import LoginPage from "./components/LoginPage";
import CustomerActivation from "./components/CustomerActivation";
import { RoleManagement } from "./components/RoleManagement";
import { 
  Building2, Users, ShieldAlert, Heart, Sun, Moon, 
  Languages, LogOut, ChevronRight, Activity, ShieldCheck, 
  Settings2, HelpCircle, Pill, Receipt, FileText, Settings, Briefcase,
  Calendar, Stethoscope, BedDouble, FileSpreadsheet,
  Maximize2, Minimize2, Monitor, Cloud, CheckCircle2, RefreshCw, Database,
  Lock, AlertTriangle, KeyRound
} from "lucide-react";

export default function App() {
  // Theme state
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem("darkMode") === "true";
  });

  useEffect(() => {
    localStorage.setItem("darkMode", String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  // Full screen & Wide screen layout states
  const [isWideLayout, setIsWideLayout] = useState<boolean>(true);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState<boolean>(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsBrowserFullscreen(true);
      }).catch((err) => {
        console.error("Error attempting to enable full-screen mode:", err);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => {
          setIsBrowserFullscreen(false);
        }).catch((err) => {
          console.error("Error exiting full-screen:", err);
        });
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsBrowserFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  // Tenant / Multi-country states
  const [hospitals, setHospitals] = useState<Hospital[]>(DB.getHospitals());
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>("HOSP-001");
  const [hospitalDetails, setHospitalDetails] = useState<Hospital>(
    DB.getHospitals().find(h => h.id === "HOSP-001") || DB.getHospitals()[0]
  );

  // App boot loading state
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 900);
    return () => clearTimeout(timer);
  }, []);

  // Role Authentication states
  const [users, setUsers] = useState<UserProfile[]>(DB.getUsers());
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [showActivationPage, setShowActivationPage] = useState<boolean>(false);
  const [cloudStatus, setCloudStatus] = useState(DB.getCloudStatus());

  // Real-time license status enforcement
  useEffect(() => {
    if (currentUser && currentUser.role !== UserRole.SUPER_ADMIN && currentUser.hospitalId) {
      const licenseStatus = DB.isHospitalLicenseActive(currentUser.hospitalId);
      if (!licenseStatus.active) {
        handleLogout();
        showToast(`Account Access Suspended: ${licenseStatus.reason}`);
      }
    }
  }, [currentUser, hospitals]);

  // Subscribe to real-time database updates (including Firebase Firestore sync)
  useEffect(() => {
    const unsub = DB.subscribe((data) => {
      setHospitals(data.hospitals);
      setUsers(data.users);
      setCloudStatus(DB.getCloudStatus());
    });

    const interval = setInterval(() => {
      setCloudStatus(DB.getCloudStatus());
    }, 10000);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, []);

  const isDemoSession = Boolean(currentUser?.isDemo);

  // Register global Demo Mode action blocked toast handler
  useEffect(() => {
    DB.setDemoBlockedHandler((msg) => {
      showToast(msg);
    });
    return () => {
      DB.setDemoBlockedHandler(null);
    };
  }, []);

  // Navigation tab state
  const [activeTab, setActiveTab] = useState<string>("dashboard");

  const handleLogin = (user: UserProfile) => {
    DB.setDemoMode(Boolean(user.isDemo));
    setCurrentUser(user);
    setIsAuthenticated(true);
    if (user.hospitalId) {
      setSelectedHospitalId(user.hospitalId);
    }
    
    // Auto routing tabs based on role
    if (user.role === UserRole.SUPER_ADMIN && !user.isDemo) {
      setActiveTab("superadmin");
    } else if (user.role === UserRole.PATIENT) {
      setActiveTab("patients");
    } else {
      setActiveTab("dashboard");
    }

    if (user.isDemo) {
      showToast("Demo Mode Active: Read-only preview. Editing, deleting, exporting & settings are restricted.");
    }
  };

  const handleLogout = () => {
    DB.setDemoMode(false);
    setCurrentUser(null);
    setIsAuthenticated(false);
  };

  // Locale settings
  const [currentLanguage, setCurrentLanguage] = useState<string>("en");

  // Audit transaction alerts
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Synchronize tenant parameters
  useEffect(() => {
    const allHospitals = DB.getHospitals();
    const selected = allHospitals.find(h => h.id === selectedHospitalId);
    if (selected) {
      setHospitalDetails(selected);
      // Automatically switch default translation language based on hospital choice
      if (selected.id === "HOSP-001") {
        setCurrentLanguage("en");
      } else if (selected.id === "HOSP-002") {
        setCurrentLanguage("en");
      }
    } else if (allHospitals.length > 0) {
      setSelectedHospitalId(allHospitals[0].id);
      setHospitalDetails(allHospitals[0]);
    }
  }, [selectedHospitalId, hospitals]);

  // Synchronize users lists when DB is modified
  const handleRefreshHospital = () => {
    setHospitals(DB.getHospitals());
    const selected = DB.getHospitals().find(h => h.id === selectedHospitalId);
    if (selected) {
      setHospitalDetails(selected);
    }
  };

  const handleLogAction = (action: string, details: string) => {
    if (!currentUser || currentUser.isDemo) return;
    DB.logAction(
      currentUser.role === UserRole.SUPER_ADMIN ? null : selectedHospitalId,
      currentUser.id,
      currentUser.name,
      currentUser.role,
      action,
      details
    );
    showToast(`${action}: ${details}`);
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Change currently authenticated user
  const handleUserChange = (userId: string) => {
    const targetUser = DB.getUsers().find(u => u.id === userId);
    if (targetUser) {
      setCurrentUser(targetUser);
      if (targetUser.hospitalId) {
        setSelectedHospitalId(targetUser.hospitalId);
      }
      
      // Auto routing tabs based on role
      if (targetUser.role === UserRole.SUPER_ADMIN) {
        setActiveTab("superadmin");
      } else if (targetUser.role === UserRole.PATIENT) {
        setActiveTab("patients");
      } else {
        setActiveTab("dashboard");
      }
      showToast(`Logged in as ${targetUser.name} (${targetUser.role})`);
    }
  };

  const handleHospitalChange = (id: string) => {
    setSelectedHospitalId(id);
    
    // Automatically match a user profile in this hospital
    const matchUser = DB.getUsers().find(u => u.hospitalId === id);
    if (matchUser) {
      setCurrentUser(matchUser);
    }
    showToast(`Switched workspace to Hospital tenant ID: ${id}`);
  };

  const isRtl = getRTL(currentLanguage);

  return (
    <div className={`${darkMode ? "dark" : ""} min-h-screen font-sans antialiased bg-[#F4F7FA] dark:bg-[#09111E] text-slate-800 dark:text-slate-100 transition-colors duration-200`} dir={isRtl ? "rtl" : "ltr"}>
      
      {isLoading ? (
        <div className="min-h-screen bg-[#0B2545] text-white flex flex-col items-center justify-center p-4">
          <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mb-6 shadow-xl animate-pulse">
            <Heart className="w-8 h-8 text-teal-300 animate-bounce" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-2">
            CareMatrix Hospital OS
          </h1>
          <p className="text-xs text-slate-300 mb-6 font-medium">
            Initializing secure multi-tenant cloud database &amp; clinical modules...
          </p>
          <div className="w-48 bg-white/10 h-1.5 rounded-full overflow-hidden">
            <div className="bg-teal-400 h-full rounded-full animate-[indeterminate_1.5s_infinite_linear]" style={{ width: "65%" }} />
          </div>
        </div>
      ) : !isAuthenticated ? (
        showActivationPage ? (
          <CustomerActivation
            onBackToLogin={() => setShowActivationPage(false)}
            onSuccess={(newUser) => {
              setShowActivationPage(false);
              handleLogin(newUser);
              showToast(`Hospital account activated successfully! Logged in as ${newUser.name}`);
            }}
          />
        ) : (
          <LoginPage
            onLogin={handleLogin}
            onOpenActivation={() => setShowActivationPage(true)}
          />
        )
      ) : (
        <>
          {/* Toast alert box */}
          {toastMessage && (
            <div className="fixed bottom-5 right-5 z-50 bg-slate-900/90 text-white dark:bg-white dark:text-slate-950 px-4 py-3 rounded-xl border border-slate-700/50 shadow-2xl flex items-center gap-2 max-w-sm animate-in slide-in-from-bottom-5 font-mono text-xs">
              <Activity className="w-4 h-4 text-teal-400 shrink-0 animate-pulse" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* PRIMARY CLINICAL HEADER */}
          <header id="primary-header" className="bg-white dark:bg-[#0F1929] border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40">
            <div className={`mx-auto px-4 sm:px-6 ${isWideLayout ? "max-w-full lg:px-8" : "max-w-7xl lg:px-8"} h-16 flex items-center justify-between gap-4 transition-all duration-200`}>
              
              {/* Hospital Brand Crest */}
              <div className="flex items-center gap-3 min-w-0">
                {hospitalDetails?.logoUrl ? (
                  <img src={hospitalDetails.logoUrl} alt="Hospital Logo" referrerPolicy="no-referrer" className="w-9 h-9 object-contain bg-white rounded-lg border border-slate-200 dark:border-slate-700 shrink-0" />
                ) : (
                  <div className="w-9 h-9 bg-[#0B3C5D] dark:bg-teal-700 rounded-lg text-white flex items-center justify-center shrink-0">
                    <Heart className="w-4 h-4 text-teal-300 dark:text-white" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-white text-base sm:text-lg tracking-tight truncate">
                    {currentUser?.role !== UserRole.SUPER_ADMIN && hospitalDetails?.name 
                      ? hospitalDetails.name 
                      : translate("app_title", currentLanguage)}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                    {currentUser?.role !== UserRole.SUPER_ADMIN && hospitalDetails?.name 
                      ? `${hospitalDetails.name} · Clinical Operations Portal` 
                      : translate("tagline", currentLanguage)}
                  </p>
                </div>
              </div>

              {/* Right workstation actions */}
              <div className="flex items-center gap-2 shrink-0">
                {/* Firebase Cloud Sync Indicator / Demo Sandbox Badge */}
                {isDemoSession ? (
                  <button
                    type="button"
                    onClick={() => showToast("Demo Restriction: Cloud sync is disabled in Demo Mode.")}
                    className="cursor-pointer px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0"
                    title="Restricted Demo Sandbox — Changes are not saved to Firebase."
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span className="hidden md:inline">Demo Mode (Read-Only)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      DB.syncWithCloud();
                      showToast("Syncing clinical records with cloud database...");
                    }}
                    className="cursor-pointer px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600/40 whitespace-nowrap shrink-0"
                    title="Cloud database synchronization status. Click to sync."
                  >
                    <span className={`inline-block rounded-full h-2 w-2 shrink-0 ${
                      cloudStatus.status === "connected" ? "bg-emerald-600" : cloudStatus.status === "syncing" ? "bg-amber-500" : "bg-slate-400"
                    }`} />
                    <Cloud className="w-3.5 h-3.5 shrink-0 text-[#0B3C5D] dark:text-teal-400" />
                    <span className="hidden md:inline">
                      {cloudStatus.status === "connected" ? "Cloud Synced" : cloudStatus.status === "syncing" ? "Syncing..." : "Offline Mode"}
                    </span>
                  </button>
                )}

                {/* Light/Dark Theme Toggle */}
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className="px-2.5 py-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
                  title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                >
                  {darkMode ? (
                    <>
                      <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="hidden sm:inline">Light</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4 text-[#0B3C5D] shrink-0" />
                      <span className="hidden sm:inline">Dark</span>
                    </>
                  )}
                </button>

                {/* Widescreen Toggle */}
                <button 
                  onClick={() => setIsWideLayout(!isWideLayout)}
                  className="px-2.5 py-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors hidden sm:flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
                  title={isWideLayout ? "Switch to Compact Layout" : "Switch to Wide Layout"}
                >
                  <Monitor className="w-4 h-4" />
                  <span className="hidden xl:inline">{isWideLayout ? "Standard" : "Wide"}</span>
                </button>

                {/* Native Browser Fullscreen Button */}
                <button 
                  onClick={toggleFullscreen}
                  className="px-2.5 py-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors hidden sm:flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
                  title={isBrowserFullscreen ? "Exit Fullscreen" : "Go Fullscreen"}
                >
                  {isBrowserFullscreen ? (
                    <Minimize2 className="w-4 h-4 text-amber-500 shrink-0" />
                  ) : (
                    <Maximize2 className="w-4 h-4 text-[#0B3C5D] dark:text-teal-400 shrink-0" />
                  )}
                </button>

                <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block"></div>

                <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>

            </div>
          </header>

          {/* DEMO RESTRICTION BANNER */}
          {isDemoSession && (
            <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800/80 px-4 py-2">
              <div className={`mx-auto ${isWideLayout ? "max-w-full lg:px-4" : "max-w-7xl lg:px-4"} flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs`}>
                <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-medium">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>
                    <strong className="font-bold">Demo Mode (Restricted):</strong>{" "}
                    Read-only preview. Creating, editing, deleting, exporting/printing, RBAC &amp; hospital settings are disabled.
                  </span>
                </div>
                <button
                  onClick={() => {
                    handleLogout();
                    setShowActivationPage(true);
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] transition cursor-pointer shadow-xs"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Activate Full License</span>
                </button>
              </div>
            </div>
          )}

          {/* CORE FRAME LAYOUT */}
          <div className={`mx-auto px-4 sm:px-6 ${isWideLayout ? "max-w-full lg:px-8" : "max-w-7xl lg:px-8"} transition-all duration-300 ${isDemoSession ? "lg:h-[calc(100vh-6.75rem)]" : "lg:h-[calc(100vh-4rem)]"} lg:overflow-hidden flex flex-col pt-4 pb-4 lg:pt-6 lg:pb-6`}>
            <div className="flex flex-col lg:flex-row gap-6 items-stretch flex-1 min-h-0">
              
              {/* Clinical Navigation Sidebar Rail */}
              <aside className="w-full lg:w-64 lg:shrink-0 bg-white dark:bg-[#0F1929] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-col justify-between transition-all duration-200 overflow-y-auto lg:h-full">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 px-3 pt-1 pb-1.5 border-b border-slate-100 dark:border-slate-800 mb-2">
                    Clinical Workstation
                  </div>

                {currentUser?.role === UserRole.SUPER_ADMIN && (
                  <button
                    onClick={() => setActiveTab("superadmin")}
                    className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                      activeTab === "superadmin"
                        ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Super Admin Portal</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                  </button>
                )}

                {(currentUser?.role === UserRole.SUPER_ADMIN || currentUser?.role === UserRole.HOSPITAL_ADMIN || (currentUser?.role && DB.hasPermission(currentUser.role, "settings"))) && (
                  <button
                    onClick={() => setActiveTab("roles")}
                    className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                      activeTab === "roles"
                        ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Role Control (RBAC)</span>
                    </div>
                    {isDemoSession ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <ChevronRight className="w-3.5 h-3.5 opacity-70" />}
                  </button>
                )}

                {currentUser?.role !== UserRole.SUPER_ADMIN && (
                  <div className="space-y-1">
                    {currentUser?.role && DB.hasPermission(currentUser.role, "dashboard") && (
                      <button
                        onClick={() => setActiveTab("dashboard")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "dashboard"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Activity className="w-4 h-4 shrink-0" />
                          <span>{translate("dashboard", currentLanguage)}</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                      </button>
                    )}

                    {currentUser?.role && DB.hasPermission(currentUser.role, "patients") && (
                      <button
                        onClick={() => setActiveTab("patients")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "patients"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Users className="w-4 h-4 shrink-0" />
                          <span>{translate("patients", currentLanguage)}</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                      </button>
                    )}

                    {currentUser?.role && DB.hasPermission(currentUser.role, "appointments") && (
                      <button
                        onClick={() => setActiveTab("appointments")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "appointments"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Calendar className="w-4 h-4 shrink-0" />
                          <span>Appointments</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                      </button>
                    )}

                    {currentUser?.role && DB.hasPermission(currentUser.role, "opd") && (
                      <button
                        onClick={() => setActiveTab("opd")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "opd"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Stethoscope className="w-4 h-4 shrink-0" />
                          <span>OPD &amp; Rx</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                      </button>
                    )}

                    {currentUser?.role && DB.hasPermission(currentUser.role, "ipd") && (
                      <button
                        onClick={() => setActiveTab("ipd")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "ipd"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <BedDouble className="w-4 h-4 shrink-0" />
                          <span>IPD &amp; Beds Map</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                      </button>
                    )}

                    {currentUser?.role && DB.hasPermission(currentUser.role, "lab") && (
                      <button
                        onClick={() => setActiveTab("lab")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "lab"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <FileSpreadsheet className="w-4 h-4 shrink-0" />
                          <span>Diagnostics (Lab)</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                      </button>
                    )}

                    {currentUser?.role && DB.hasPermission(currentUser.role, "emergency") && (
                      <button
                        onClick={() => setActiveTab("emergency")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "emergency"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Activity className="w-4 h-4 shrink-0" />
                          <span>Trauma &amp; Blood Bank</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                      </button>
                    )}

                    <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 px-3 pt-3 pb-1 border-t border-slate-100 dark:border-slate-800 mt-2">
                      Pharmacy &amp; Finance
                    </div>

                    {currentUser?.role && DB.hasPermission(currentUser.role, "pharmacy") && (
                      <button
                        onClick={() => setActiveTab("pharmacy")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "pharmacy"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Pill className="w-4 h-4 shrink-0" />
                          <span>Pharmacy</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                      </button>
                    )}

                    {currentUser?.role && DB.hasPermission(currentUser.role, "billing") && (
                      <button
                        onClick={() => setActiveTab("billing")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "billing"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Receipt className="w-4 h-4 shrink-0" />
                          <span>Billing Ledger</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                      </button>
                    )}

                    {currentUser?.role && DB.hasPermission(currentUser.role, "hr") && (
                      <button
                        onClick={() => setActiveTab("hr")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "hr"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Briefcase className="w-4 h-4 shrink-0" />
                          <span>Human Resources</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                      </button>
                    )}

                    {currentUser?.role && DB.hasPermission(currentUser.role, "reports") && (
                      <button
                        onClick={() => setActiveTab("reports")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "reports"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <FileText className="w-4 h-4 shrink-0" />
                          <span>Reports</span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                      </button>
                    )}

                    {currentUser?.role && DB.hasPermission(currentUser.role, "settings") && (
                      <button
                        onClick={() => setActiveTab("settings")}
                        className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center justify-between whitespace-nowrap ${
                          activeTab === "settings"
                            ? "bg-[#0B3C5D] dark:bg-teal-700 text-white"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Settings className="w-4 h-4 shrink-0" />
                          <span>Settings</span>
                        </div>
                        {isDemoSession ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <ChevronRight className="w-3.5 h-3.5 opacity-70" />}
                      </button>
                    )}
                  </div>
                )}
                </div>

                {/* Active Clinician / Staff Footer Summary */}
                {currentUser && (
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 px-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#0B3C5D]/10 dark:bg-teal-900/50 text-[#0B3C5D] dark:text-teal-300 font-bold text-xs flex items-center justify-center shrink-0">
                        {currentUser.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{currentUser.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {currentUser.role} {currentUser.hospitalId ? `· ${currentUser.hospitalId}` : ""}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </aside>
              
              {/* MAIN PAGE VIEW STAGE */}
              <main className="flex-1 space-y-6 transition-all duration-300 overflow-y-auto lg:h-full pr-1 lg:pr-3 pb-12 lg:pb-4">
                
                {activeTab === "superadmin" && currentUser?.role === UserRole.SUPER_ADMIN && (
                  <SuperAdminPanel 
                    currentLanguage={currentLanguage} 
                    onLogAction={handleLogAction} 
                  />
                )}

                {activeTab === "dashboard" && currentUser?.role !== UserRole.SUPER_ADMIN && (
                  <DashboardHome
                    hospitalId={selectedHospitalId}
                    countryCode={hospitalDetails.countryCode}
                    currentLanguage={currentLanguage}
                    userId={currentUser.id}
                    userName={currentUser.name}
                    userRole={currentUser.role}
                    hospitalDetails={hospitalDetails}
                    onNavigate={(tab) => setActiveTab(tab)}
                  />
                )}

                {activeTab === "patients" && (
                  <PatientManagement
                    hospitalId={selectedHospitalId}
                    countryCode={hospitalDetails.countryCode}
                    currentLanguage={currentLanguage}
                    userId={currentUser.id}
                    userName={currentUser.name}
                    userRole={currentUser.role}
                    onLogAction={handleLogAction}
                  />
                )}

                {["appointments", "opd", "ipd", "lab", "emergency"].includes(activeTab) && currentUser?.role !== UserRole.SUPER_ADMIN && (
                  <ClinicalModules
                    hospitalId={selectedHospitalId}
                    countryCode={hospitalDetails.countryCode}
                    currentLanguage={currentLanguage}
                    userId={currentUser.id}
                    userName={currentUser.name}
                    userRole={currentUser.role}
                    onLogAction={handleLogAction}
                    activeSubTab={activeTab as any}
                  />
                )}

                {["pharmacy", "billing", "hr", "reports"].includes(activeTab) && currentUser?.role !== UserRole.SUPER_ADMIN && (
                  <SupportModules
                    hospitalId={selectedHospitalId}
                    countryCode={hospitalDetails.countryCode}
                    currentLanguage={currentLanguage}
                    userId={currentUser.id}
                    userName={currentUser.name}
                    userRole={currentUser.role}
                    hospitalDetails={hospitalDetails}
                    onRefreshHospital={handleRefreshHospital}
                    onLogAction={handleLogAction}
                    activeSubTab={activeTab as any}
                  />
                )}

                {activeTab === "settings" && currentUser?.role !== UserRole.SUPER_ADMIN && (
                  isDemoSession ? (
                    <div className="p-8 text-center bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/70 rounded-2xl shadow-xs">
                      <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center mx-auto mb-3">
                        <Lock className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                      </div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-base">Hospital Settings Restricted in Demo Mode</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto leading-relaxed">
                        Hospital configuration, country/currency/tax preferences, and database backup &amp; restore are locked during Demo preview. Activate a full license to customize your hospital settings.
                      </p>
                      <button
                        onClick={() => {
                          handleLogout();
                          setShowActivationPage(true);
                        }}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Activate Full License</span>
                      </button>
                    </div>
                  ) : (
                    <SupportModules
                      hospitalId={selectedHospitalId}
                      countryCode={hospitalDetails.countryCode}
                      currentLanguage={currentLanguage}
                      userId={currentUser.id}
                      userName={currentUser.name}
                      userRole={currentUser.role}
                      hospitalDetails={hospitalDetails}
                      onRefreshHospital={handleRefreshHospital}
                      onLogAction={handleLogAction}
                      activeSubTab="settings"
                    />
                  )
                )}

                {activeTab === "roles" && (
                  isDemoSession ? (
                    <div className="p-8 text-center bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/70 rounded-2xl shadow-xs">
                      <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center mx-auto mb-3">
                        <Lock className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                      </div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-base">Role &amp; User Control Restricted in Demo Mode</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto leading-relaxed">
                        Managing staff accounts, resetting user passwords, and modifying RBAC permissions are disabled in Demo Mode for security.
                      </p>
                      <button
                        onClick={() => {
                          handleLogout();
                          setShowActivationPage(true);
                        }}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Activate Full License</span>
                      </button>
                    </div>
                  ) : (
                    <RoleManagement
                      hospitalId={selectedHospitalId}
                      currentLanguage={currentLanguage}
                      userId={currentUser.id}
                      userName={currentUser.name}
                      userRole={currentUser.role}
                      onLogAction={handleLogAction}
                    />
                  )
                )}

                {activeTab === "superadmin" && currentUser?.role !== UserRole.SUPER_ADMIN && (
                  <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                    <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-800 dark:text-white text-base">Workspace Access Restricted</h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                      You are not authorized to view the Super Admin interface. Please toggle your active role to Super Admin in the top toolbar to access this cockpit.
                    </p>
                  </div>
                )}
              </main>
            </div>
          </div>
        </>
      )}

    </div>
  );
}
