import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ConfirmProvider } from './context/ConfirmContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './components/AppLayout';
import { LoginIntro } from './components/LoginIntro';
import { LoginView } from './views/LoginView';
import { HomeRedirect } from './views/HomeRedirect';
import { PublicWelcomeView } from './views/PublicWelcomeView';
import { SinPermisosView } from './views/SinPermisosView';
import { PaginaPublicaAdminView } from './views/PaginaPublicaAdminView';
import {
  InicioView,
  PersonasView,
  ClasesView,
  ClassroomDetailView,
  FinanzasView,
  UsuariosView,
  MisClasesView,
  StudentClassroomDetailView,
  CalendarioView,
  AuditoriaView,
  BuzonPastoralAdminView,
} from './views/modules';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <ToastProvider>
        <ConfirmProvider>
          <LoginIntro />
          <BrowserRouter>
        <Routes>
          {/* Ruta pública de login */}
          <Route path="/login" element={<LoginView />} />

          {/* Ruta explícita para usuarios sin roles o sin permisos (nunca redirige a "/") */}
          <Route path="/sin-permisos" element={<SinPermisosView />} />

          {/* Ruta pública de bienvenida (accesible tanto sin sesión como con sesión) */}
          <Route path="/bienvenida" element={<PublicWelcomeView />} />

          {/* Redirección raíz según sesión y roles (HomeRedirect) */}
          <Route path="/" element={<HomeRedirect />} />

          {/* Rutas protegidas dentro del Layout de la aplicación */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            {/* Todos los roles autenticados: Inicio */}
            <Route
              path="/inicio"
              element={
                <ProtectedRoute allowedRoles={['admin', 'tesorero', 'maestro', 'alumno']}>
                  <InicioView />
                </ProtectedRoute>
              }
            />

            {/* Todos los roles autenticados: Calendario */}
            <Route
              path="/calendario"
              element={
                <ProtectedRoute allowedRoles={['admin', 'tesorero', 'maestro', 'alumno']}>
                  <CalendarioView />
                </ProtectedRoute>
              }
            />

            {/* admin: Personas, Clases, Finanzas, Usuarios */}
            <Route
              path="/personas"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <PersonasView />
                </ProtectedRoute>
              }
            />
            <Route
              path="/clases"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ClasesView />
                </ProtectedRoute>
              }
            />
            {/* Gestión del Aula (Lado Maestro y Admin) */}
            <Route
              path="/clases/ciclo/:id"
              element={
                <ProtectedRoute allowedRoles={['admin', 'maestro']}>
                  <ClassroomDetailView />
                </ProtectedRoute>
              }
            />
            <Route
              path="/usuarios"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <UsuariosView />
                </ProtectedRoute>
              }
            />
            <Route
              path="/auditoria"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AuditoriaView />
                </ProtectedRoute>
              }
            />

            {/* admin: Buzón Pastoral y Consejería (Privado para Pastores y Delegados) */}
            <Route
              path="/buzon-pastoral"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <BuzonPastoralAdminView />
                </ProtectedRoute>
              }
            />

            {/* admin: Página pública y Vida en Oasis */}
            <Route
              path="/pagina-publica"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <PaginaPublicaAdminView />
                </ProtectedRoute>
              }
            />

            {/* admin, tesorero: Finanzas */}
            <Route
              path="/finanzas"
              element={
                <ProtectedRoute allowedRoles={['admin', 'tesorero']}>
                  <FinanzasView />
                </ProtectedRoute>
              }
            />

            {/* maestro, alumno: Mis clases */}
            <Route
              path="/mis-clases"
              element={
                <ProtectedRoute allowedRoles={['maestro', 'alumno']}>
                  <MisClasesView />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mis-clases/ciclo/:id"
              element={
                <ProtectedRoute allowedRoles={['maestro', 'alumno']}>
                  <StudentClassroomDetailView />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Ruta por defecto para cualquier URL no reconocida */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
        </ConfirmProvider>
      </ToastProvider>
      <Analytics />
    </AuthProvider>
  );
};

export default App;
